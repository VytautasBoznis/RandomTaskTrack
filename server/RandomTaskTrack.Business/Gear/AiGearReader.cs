using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Plants;
using RandomTaskTrack.Data.Models.Ai;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Gear;
using RandomTaskTrack.Interfaces.Ai;
using RandomTaskTrack.Interfaces.Gear;

namespace RandomTaskTrack.Business.Gear;

/// <summary>
/// Reads a photo of something in the house. One completion with web search, as
/// AiPlantResearcher does it: the front of a bag names the product, and what is
/// in it and how much to use is published more legibly than it is photographed.
/// </summary>
public class AiGearReader : IGearReader
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web);

    /// <summary>Thinking comes out of this too. See AiPlantResearcher.</summary>
    private const int MaxTokens = 8000;

    private const string Prompt = """
        You look at photos of something a household owns, and write down what it is and how to use it. Often it is for keeping plants: potting soil, plant food, a pest treatment, a pot, a lamp. It can also be a tool, a part or a device. The photos are all of the same thing.

        Reply with a single JSON object and nothing else. No prose before or after it, no code fences. Use these keys exactly:

        {
          "name": "Compo orchid fertiliser",
          "kind": "tool | equipment | part | consumable",
          "specs": "NPK 3-4-5, liquid, 500 ml",
          "amount": 500,
          "unit": "ml | l | g | kg | m | pcs",
          "summary": "What it is, in one or two sentences.",
          "contents": "What is in it: the NPK numbers and trace elements of a plant food, the ingredients and pH of a soil, the active ingredient of a treatment.",
          "use": "How to use it, with the dose and how often.",
          "goodFor": "What it suits, and what it does not.",
          "watchOut": "What goes wrong when it is misused, how to store it, and whether it is unsafe around cats, dogs or children.",
          "confidence": "high | medium | low",
          "reasoning": "What you could not read, or what else it could be. Empty when confidence is high."
        }

        Rules:

        - Read the label first. When it names a product, search the web for that product for whatever the photos do not show.
        - `amount` and `unit` are what a full package holds, as printed on it. Use null for both when it is not a consumable, or when you cannot tell. Do not guess it from the size of the bag.
        - Give a dose only when it is on the label or published by the maker for this exact product. Otherwise say in `use` to follow the label. The wrong dose kills plants.
        - Loose soil or an unmarked bottle has no label. Say what can be seen, such as texture, perlite, bark, how wet it is, mould or pests, and use "low" or "medium". Never name a chemical from its colour.
        - `name` is short, the way someone would write it on a list. `specs` is one line.
        - What the owner tells you about it is right unless the label plainly says otherwise. Then say so in `reasoning`.
        - Every text field is one to three short sentences, in English whatever the label is in. This is read on a wall tablet, standing up. Metric units.
        - Leave a field as an empty string when you have nothing useful to say.
        """;

    private readonly IAiProvider _provider;
    private readonly ILogger<AiGearReader> _logger;

    public AiGearReader(IAiProvider provider, ILogger<AiGearReader> logger)
    {
        _provider = provider;
        _logger = logger;
    }

    public async Task<GearReadingResult> ReadAsync(GearItem item, List<AiImage> images, CancellationToken cancellationToken)
    {
        AiResponse response = await _provider.CompleteAsync(
            new AiRequest
            {
                SystemPrompt = Prompt,
                MaxTokens = MaxTokens,
                AllowWebSearch = true,
                Messages = [AiMessage.FromUser(Describe(item), images)]
            },
            cancellationToken);

        if (response.StopReason is AiStopReason.Refusal or AiStopReason.MaxTokens)
        {
            _logger.LogWarning("Reading gear stopped at {Reason} after {Output} output tokens", response.StopReason, response.Usage.OutputTokens);

            throw new AiProviderException(
                response.StopReason == AiStopReason.Refusal
                    ? "The AI declined to look at that."
                    : "The answer ran past the length it is allowed.",
                ExceptionCodes.GEAR_READING_FAILED);
        }

        return new GearReadingResult { Reading = Clean(Parse(response.Content)), Model = response.Model };
    }

    private static string Describe(GearItem item)
    {
        var builder = new StringBuilder();

        void Say(string label, string value)
        {
            if (value != "")
            {
                builder.AppendLine($"{label}: {value}");
            }
        }

        // The kind of one without a name was never really picked.
        if (item.Name != "")
        {
            Say("I call it", item.Name);
            Say("I have it down as", item.Kind.ToString().ToLowerInvariant());
        }

        Say("What I know about it", item.Specs);
        Say("I use it for", item.UsedFor);
        builder.AppendLine("What is this, and how do I use it?");

        return builder.ToString();
    }

    private GearReading Parse(string? content)
    {
        try
        {
            return JsonSerializer.Deserialize<GearReading>(AiPlantResearcher.ExtractJson(content), Options) ?? new GearReading();
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "The reading of a gear photo was not a GearReading");

            throw new AiProviderException(
                "The answer came back in a shape this app could not read.",
                ExceptionCodes.GEAR_READING_FAILED,
                "Try again — the same question usually works on a second ask.");
        }
    }

    private static GearReading Clean(GearReading reading)
    {
        string unit = Tidy(reading.Unit).ToLowerInvariant();
        bool measured = reading.Amount is > 0 and <= 1_000_000 && GearUnits.All.Contains(unit);
        string name = Tidy(reading.Name);

        return new GearReading
        {
            Name = name.Length > 200 ? name[..200] : name,
            Kind = Tidy(reading.Kind).ToLowerInvariant(),
            Specs = Tidy(reading.Specs),
            Amount = measured ? reading.Amount : null,
            Unit = measured ? unit : null,
            Summary = Tidy(reading.Summary),
            Contents = Tidy(reading.Contents),
            Use = Tidy(reading.Use),
            GoodFor = Tidy(reading.GoodFor),
            WatchOut = Tidy(reading.WatchOut),
            Confidence = Tidy(reading.Confidence).ToLowerInvariant(),
            Reasoning = Tidy(reading.Reasoning)
        };
    }

    private static string Tidy(string? text) => (text ?? "").Trim();
}
