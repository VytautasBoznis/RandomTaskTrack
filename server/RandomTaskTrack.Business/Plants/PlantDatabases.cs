using System.Collections.Concurrent;
using System.Globalization;
using System.Net;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using RandomTaskTrack.Data.Models.ConfigurationOptions;
using RandomTaskTrack.Data.Models.Plants;

namespace RandomTaskTrack.Business.Plants;

/// <summary>
/// Checks a plant the AI came up with against databases: GBIF for whether the name
/// exists and is current, Perenual for poison, Open Plantbook for numbers.
///
/// The last two need a key and are left out without one. One that is down, over its
/// daily limit or does not know the plant is left out too: nothing here can fail a
/// search that has been paid for.
/// </summary>
public class PlantDatabases
{
    private const string PerenualUrl = "https://perenual.com/api/v2/";
    private const string PlantbookUrl = "https://open.plantbook.io/api/v1/plant/detail/";

    private readonly GbifSpecies _species;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly PlantDatabaseOptions _options;
    private readonly ILogger<PlantDatabases> _logger;

    /// <summary>What they answered, including that they do not know it. Both have a
    /// daily limit. Failures are not kept.</summary>
    private readonly ConcurrentDictionary<string, Answer?> _known = new(StringComparer.OrdinalIgnoreCase);

    public PlantDatabases(
        GbifSpecies species,
        IHttpClientFactory httpClientFactory,
        IOptions<PlantDatabaseOptions> options,
        ILogger<PlantDatabases> logger)
    {
        _species = species;
        _httpClientFactory = httpClientFactory;
        _options = options.Value;
        _logger = logger;
    }

    /// <summary>The name the plant goes by today, a variety included, and what is known under it.</summary>
    public async Task<(string LatinName, PlantFacts Facts)> CheckAsync(string latinName)
    {
        GbifName? match = await _species.FindAsync(latinName);
        var facts = new PlantFacts { NameUnknown = match is { Key: null } };

        // Without the variety, which none of them knows.
        string[] names = match?.Key is null
            ? [string.Join(' ', latinName.Split(' ', StringSplitOptions.RemoveEmptyEntries).Take(2))]
            : [match.Species, match.Name];

        if (match is { Key: not null, IsOld: true } && latinName.Contains(match.Name, StringComparison.OrdinalIgnoreCase))
        {
            facts.OldName = match.Name;
            latinName = latinName.Replace(match.Name, match.Species, StringComparison.OrdinalIgnoreCase);
        }

        Answer?[] answers = await Task.WhenAll(
            AskAsync("Perenual", _options.PerenualKey, names, AskPerenualAsync),
            AskAsync("Open Plantbook", _options.PlantbookKey, names, AskPlantbookAsync));

        facts.PoisonousToPets = answers[0]?.PoisonousToPets;
        facts.PoisonousToPeople = answers[0]?.PoisonousToPeople;
        facts.Found = answers.Where(answer => answer is not null && answer.Line != "").Select(answer => answer!.Line).ToList();

        return (latinName, facts);
    }

    /// <summary>Under today's name first, then under the old one, which they may not have changed.</summary>
    private async Task<Answer?> AskAsync(
        string database,
        string key,
        string[] names,
        Func<HttpClient, string, string, Task<Answer?>> ask)
    {
        if (string.IsNullOrWhiteSpace(key))
        {
            return null;
        }

        foreach (string name in names.Distinct(StringComparer.OrdinalIgnoreCase))
        {
            if (!_known.TryGetValue($"{database}: {name}", out Answer? answer))
            {
                try
                {
                    answer = await ask(_httpClientFactory.CreateClient(nameof(PlantDatabases)), key, name);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "{Database} did not answer for {LatinName}", database, name);

                    return null;
                }

                _known[$"{database}: {name}"] = answer;
            }

            if (answer is not null)
            {
                return answer;
            }
        }

        return null;
    }

    private static async Task<Answer?> AskPerenualAsync(HttpClient client, string key, string name)
    {
        string secret = Uri.EscapeDataString(key);

        using JsonDocument list = JsonDocument.Parse(
            await client.GetStringAsync($"{PerenualUrl}species-list?key={secret}&q={Uri.EscapeDataString(name)}"));

        // It searches in every name there is, so most of what comes back is something else.
        JsonElement species = list.RootElement.GetProperty("data").EnumerateArray().FirstOrDefault(item =>
            item.GetProperty("scientific_name").EnumerateArray().Any(other =>
                string.Equals(other.GetString(), name, StringComparison.OrdinalIgnoreCase)));

        if (species.ValueKind == JsonValueKind.Undefined)
        {
            return null;
        }

        using JsonDocument document = JsonDocument.Parse(
            await client.GetStringAsync($"{PerenualUrl}species/details/{species.GetProperty("id").GetInt64()}?key={secret}"));

        JsonElement details = document.RootElement;

        // Past the free species it sends a note about upgrading in place of values,
        // which none of these take for an answer.
        bool? pets = Flag(details, "poisonous_to_pets");
        bool? people = Flag(details, "poisonous_to_humans");

        string[] says =
        [
            pets is null ? "" : pets.Value ? "poisonous to pets" : "not poisonous to pets",
            people is null ? "" : people.Value ? "poisonous to people" : "not poisonous to people",
            Flag(details, "invasive") == true ? "invasive" : "",
            Flag(details, "rare") == true ? "rare" : ""
        ];

        return new Answer(pets, people, Line("Perenual", says));
    }

    private static async Task<Answer?> AskPlantbookAsync(HttpClient client, string key, string name)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Get,
            $"{PlantbookUrl}{Uri.EscapeDataString(name.ToLowerInvariant())}/");

        request.Headers.Add("Authorization", $"Token {key}");

        using HttpResponseMessage response = await client.SendAsync(request);

        if (response.StatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }

        response.EnsureSuccessStatusCode();

        using JsonDocument document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());

        string[] says =
        [
            Range(document.RootElement, "light", "light_lux", " lux"),
            Range(document.RootElement, "humidity", "env_humid", "%"),
            Range(document.RootElement, "temperature", "temp", " °C")
        ];

        return new Answer(null, null, Line("Open Plantbook", says));
    }

    private static string Line(string database, string[] says)
    {
        string[] said = says.Where(text => text != "").ToArray();

        return said.Length == 0 ? "" : $"{database}: {string.Join(", ", said)}.";
    }

    /// <summary>True and false, or 1 and 0. Anything else is no answer.</summary>
    private static bool? Flag(JsonElement element, string property) =>
        !element.TryGetProperty(property, out JsonElement value)
            ? null
            : value.ValueKind switch
            {
                JsonValueKind.True => true,
                JsonValueKind.False => false,
                JsonValueKind.Number => value.GetDecimal() != 0,
                _ => null
            };

    private static string Range(JsonElement element, string label, string property, string unit)
    {
        string? Bound(string name) =>
            element.TryGetProperty(name, out JsonElement value) && value.ValueKind == JsonValueKind.Number
                ? value.GetDecimal().ToString("0.##", CultureInfo.InvariantCulture)
                : null;

        return Bound($"min_{property}") is { } min && Bound($"max_{property}") is { } max
            ? $"{label} {min} to {max}{unit}"
            : "";
    }

    private record Answer(bool? PoisonousToPets, bool? PoisonousToPeople, string Line);
}
