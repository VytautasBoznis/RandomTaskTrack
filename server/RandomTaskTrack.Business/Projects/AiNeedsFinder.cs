using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Plants;
using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Models.Ai;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Gear;
using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Interfaces.Ai;
using RandomTaskTrack.Interfaces.Projects;

namespace RandomTaskTrack.Business.Projects;

/// <summary>
/// One completion with web search, as AiPlantResearcher does it. Gear and needs
/// go in as g1 and n1 rather than by their ids: shorter, and a model copies them
/// back without mistakes.
/// </summary>
public class AiNeedsFinder : INeedsFinder
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web);

    /// <summary>Thinking comes out of this too. See AiPlantResearcher.</summary>
    private const int MaxTokens = 16000;

    private const int MaxNeeds = 40;
    private const decimal MaxPrice = 100_000;

    private const string SharedRules = """
        Reply with a single JSON object and nothing else. No prose before or after it, no code fences. Use these keys exactly:

        {
          "summary": "Two to four sentences.",
          "needs": [
            {
              "id": "n3",
              "name": "Drip tubing",
              "kind": "tool | equipment | part | consumable",
              "quantity": "5 m",
              "specs": "4 mm inside, for low pressure drippers",
              "why": "What it does here, in one sentence.",
              "optional": false,
              "price": 8,
              "have": "g7",
              "note": ""
            }
          ]
        }

        Rules for the list:

        - List everything it takes, tools as well, the most important first. One line per thing to buy or fetch. Leave out what every home has, such as scissors, water or a wall socket.
        - `optional` is true for what makes it better but is not required.
        - `name` is generic and short, the way someone would write it on a shopping list. Not a brand, unless only that one works.
        - `specs` is what to check before buying: size, voltage, thread, material. Parts on the list have to fit each other.
        - `quantity` is a number and a unit out of ml, l, g, kg, m, pcs for a consumable, and a plain count such as "2" for anything else.
        - `price` is a rough price in euros for the whole quantity, bought in Europe, as a plain number. Use null when you have no idea.
        - Search the web only when you are unsure that a part exists or fits, or of its price.

        Rules for matching:

        - `have` is the id of the gear that covers the need, or null. Go by what the item is and what its specs and contents say, not by its name alone.
        - Match only what would really do the job. A 5 V pump does not cover a need for a 12 V one. When unsure, use null: a wrong match means something is not bought.
        - Gear already used for something else still counts. Match it. The app shows that warning.
        - When there is some but not enough, use null, give the full quantity needed, and say what there is in `note`: "You have 1 m, this takes 5 m."
        - `note` is one short sentence, only for something they should know about the match or the lack of one. Otherwise empty.
        - One item covers one need, unless it can really do both at once.

        Rules for a list from last time:

        - Give a need that is still needed the same `id` again, even when you reword it. Use null as the `id` of a new one. Leave out what is no longer needed.
        - What the owner said about a need is right. When they say which gear covers it, plan around that item. Do not match gear they said is not it. Do not list anything they said is not needed, and do not replace it with something similar.

        Everything is in English, in short sentences. This is read on a wall tablet, standing up. Metric units.
        """;

    private const string ProjectPrompt = $$"""
        Someone wants to build or set something up at home. You work out what it takes, and which of that they already have.

        You are given what they want, a list of the gear they own, and the list of needs from last time if there is one. Pick one sensible way of doing it for a home, the simplest that does the job, and list what that way takes.

        `summary` is how you would build it. Say what you assumed.

        {{SharedRules}}
        """;

    private const string PlantPrompt = $$"""
        Someone keeps a plant at home, or wants to. You work out what it takes to keep it well there, and which of that they already have.

        You are given the plant and what is known about its care, what it is like at home, a list of the gear they own, and the list of needs from last time if there is one.

        `summary` is how well their home suits this plant: what fits already, what does not, and what you assumed.

        Rules for a plant:

        - List what this plant takes: what it grows in, what it is fed, what it climbs, and whatever closes a gap between what it wants and what it is like at home, such as a grow light or a humidifier. List nothing for a condition the home meets already. When you were not told what it is like at home, say so in `summary`, and make such equipment optional.
        - Do not list the plant itself, its seeds, or remedies for pests and problems it might get one day.
        - For a plant they want, list what it takes from the day it comes home.
        - For a plant they have, it is in a pot with soil already. List a new pot or fresh soil as optional, unless what you are told says it needs repotting now.
        - For a seed packet, list what it takes to sow it and raise it.
        - What it takes belongs on the list when they have it too, matched. So the list is never empty: it has at least the soil and the feed.

        {{SharedRules}}
        """;

    private readonly IAiProvider _provider;
    private readonly ILogger<AiNeedsFinder> _logger;

    public AiNeedsFinder(IAiProvider provider, ILogger<AiNeedsFinder> logger)
    {
        _provider = provider;
        _logger = logger;
    }

    public Task<NeedsAnswer> FindForProjectAsync(
        Project project,
        List<GearItem> gear,
        string homeConditions,
        CancellationToken cancellationToken) =>
        FindAsync(ProjectPrompt, Describe(project), project.Needs, gear, homeConditions, cancellationToken);

    public Task<NeedsAnswer> FindForPlantAsync(
        PlantDto plant,
        List<GearItem> gear,
        string homeConditions,
        CancellationToken cancellationToken) =>
        FindAsync(PlantPrompt, Describe(plant), plant.Needs, gear, homeConditions, cancellationToken);

    private async Task<NeedsAnswer> FindAsync(
        string prompt,
        string what,
        List<Need> current,
        List<GearItem> gear,
        string homeConditions,
        CancellationToken cancellationToken)
    {
        // One added from a photo has no name until that is read.
        List<GearItem> named = gear.Where(item => item.Name != "").ToList();

        AiResponse response = await _provider.CompleteAsync(
            new AiRequest
            {
                SystemPrompt = prompt,
                MaxTokens = MaxTokens,
                AllowWebSearch = true,
                Messages = [AiMessage.FromUser(Describe(what, current, named, homeConditions))]
            },
            cancellationToken);

        if (response.StopReason is AiStopReason.Refusal or AiStopReason.MaxTokens)
        {
            _logger.LogWarning("Finding needs stopped at {Reason} after {Output} output tokens", response.StopReason, response.Usage.OutputTokens);

            throw new AiProviderException(
                response.StopReason == AiStopReason.Refusal
                    ? "The AI declined to answer that."
                    : "The answer ran past the length it is allowed.",
                ExceptionCodes.NEEDS_FAILED);
        }

        Answer answer = Parse(response.Content);

        List<Need> needs = (answer.Needs ?? [])
            .Where(line => !string.IsNullOrWhiteSpace(line.Name))
            .Take(MaxNeeds)
            .Select(line => ToNeed(line, current, named))
            .ToList();

        // An empty list would wipe the one there is.
        if (needs.Count == 0)
        {
            throw Unreadable();
        }

        return new NeedsAnswer { Summary = Tidy(answer.Summary, 2000), Needs = needs, Model = response.Model };
    }

    private static string Describe(Project project) => Lines(
        ("I want to build", project.Title),
        ("Details", project.Details));

    private static string Describe(PlantDto plant)
    {
        PlantProfile? profile = plant.Profile;

        string names = string.Join(", ", new[] { plant.Name, plant.Species, plant.LatinName }
            .Where(name => !string.IsNullOrWhiteSpace(name))
            .Distinct(StringComparer.OrdinalIgnoreCase));

        return Lines(
            (plant.Kind switch
            {
                PlantKind.Wanted or PlantKind.Candidate => "A plant I want to get and do not have yet",
                PlantKind.SeedPacket => "A seed packet I have not sown yet",
                _ => "A plant I have"
            }, names),
            (plant.Kind is PlantKind.Wanted or PlantKind.Candidate ? "Where it would live" : "Where it lives", plant.Location),
            ("What I know about it", plant.Description),
            ("My notes on it", plant.Notes),
            ("What it is", profile?.Summary),
            ("Light", profile?.Light),
            ("Water", profile?.Water),
            ("Humidity", profile?.Humidity),
            ("Temperature", profile?.Temperature),
            ("Soil", profile?.Soil),
            ("Feeding", profile?.Feeding),
            ("Repotting", profile?.Repotting),
            ("Sowing", profile?.Sowing?.Method),
            ("About the sowing", profile?.Sowing?.Notes));
    }

    /// <summary>One line per fact there is.</summary>
    private static string Lines(params (string Label, string? Text)[] facts) =>
        string.Join('\n', facts.Where(fact => !string.IsNullOrWhiteSpace(fact.Text)).Select(fact => $"{fact.Label}: {fact.Text}"));

    private static string Describe(string what, List<Need> needs, List<GearItem> gear, string homeConditions)
    {
        var builder = new StringBuilder();

        builder.AppendLine(what);

        if (homeConditions != "")
        {
            builder.AppendLine($"Conditions at home: {homeConditions}");
        }

        builder.AppendLine().AppendLine(gear.Count == 0 ? "I have no gear yet." : "The gear I have:");

        for (int i = 0; i < gear.Count; i++)
        {
            builder.AppendLine($"- g{i + 1}: {Describe(gear[i])}");
        }

        if (needs.Count > 0)
        {
            builder.AppendLine().AppendLine("The list from last time:");
        }

        for (int i = 0; i < needs.Count; i++)
        {
            builder.AppendLine($"- n{i + 1}: {Describe(needs[i], gear)}");
        }

        return builder.ToString();
    }

    private static string Describe(GearItem item)
    {
        GearReading? reading = item.Reading is null ? null : JsonSerializer.Deserialize<GearReading>(item.Reading, Options);

        string left = item.Amount is null ? item.Quantity : $"{item.Amount:0.###} {item.Unit} left";

        string[] facts =
        [
            item.Kind.ToString().ToLowerInvariant(),
            left == "" ? "" : $"quantity: {left}",
            item.Specs,
            reading?.Summary ?? "",
            reading?.Contents ?? "",
            item.UsedFor == "" ? "" : $"already used for: {item.UsedFor}"
        ];

        return $"{item.Name} ({string.Join("; ", facts.Where(fact => fact != ""))})";
    }

    private static string Describe(Need need, List<GearItem> gear)
    {
        string Refer(Guid id)
        {
            int index = gear.FindIndex(item => item.Id == id);

            return index < 0 ? "" : $"g{index + 1}";
        }

        var said = new List<string>();

        if (need.NotNeeded)
        {
            said.Add("I say this is not needed");
        }

        if (need.IsPicked())
        {
            said.Add($"I say {Refer(need.GearId!.Value)} covers this");
        }

        string rejected = string.Join(", ", need.RejectedIds.Select(Refer).Where(name => name != ""));

        if (rejected != "")
        {
            said.Add($"I say this is not {rejected}");
        }

        string line = string.Join(", ", new[] { need.Name, need.Quantity, need.Specs }.Where(part => part != ""));

        return said.Count == 0 ? line : $"{line}. {string.Join(". ", said)}.";
    }

    private static Need ToNeed(Line line, List<Need> needs, List<GearItem> gear) => new()
    {
        Id = Find(line.Id, 'n', needs)?.Id ?? Guid.Empty,
        Kind = Enum.TryParse(line.Kind?.Trim(), ignoreCase: true, out GearKind kind) && Enum.IsDefined(kind) ? kind : GearKind.Part,
        Name = Tidy(line.Name, 200),
        Quantity = Tidy(line.Quantity, 100),
        Specs = Tidy(line.Specs, 2000),
        Why = Tidy(line.Why, 2000),
        Optional = line.Optional ?? false,
        Price = line.Price is > 0 and <= MaxPrice ? Math.Round(line.Price.Value, 2) : null,
        GearId = Find(line.Have, 'g', gear)?.Id,
        Note = Tidy(line.Note, 2000)
    };

    /// <summary>What "g7" stands for, or nothing when there is no such thing.</summary>
    private static T? Find<T>(string? reference, char prefix, List<T> list) where T : class
    {
        string text = (reference ?? "").Trim().ToLowerInvariant();

        return text.StartsWith(prefix) && int.TryParse(text[1..], out int number) && number >= 1 && number <= list.Count
            ? list[number - 1]
            : null;
    }

    private Answer Parse(string? content)
    {
        try
        {
            return JsonSerializer.Deserialize<Answer>(AiPlantResearcher.ExtractJson(content), Options) ?? new Answer();
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "The needs came back in another shape");

            throw Unreadable();
        }
    }

    private static AiProviderException Unreadable() => new(
        "The answer came back in a shape this app could not read.",
        ExceptionCodes.NEEDS_FAILED,
        "Try again — the same question usually works on a second ask.");

    private static string Tidy(string? text, int max)
    {
        string tidy = (text ?? "").Trim();

        return tidy.Length > max ? tidy[..max] : tidy;
    }

    private class Answer
    {
        public string? Summary { get; set; }
        public List<Line>? Needs { get; set; }
    }

    private class Line
    {
        public string? Id { get; set; }
        public string? Name { get; set; }
        public string? Kind { get; set; }
        public string? Quantity { get; set; }
        public string? Specs { get; set; }
        public string? Why { get; set; }
        public bool? Optional { get; set; }
        public decimal? Price { get; set; }
        public string? Have { get; set; }
        public string? Note { get; set; }
    }
}
