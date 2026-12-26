using System.Collections.Concurrent;
using System.Text.Json;
using Microsoft.Extensions.Logging;

namespace RandomTaskTrack.Business.Plants;

/// <summary>
/// Which species a Latin name means today. Names change: Sansevieria trifasciata
/// is now Dracaena trifasciata, and GBIF gives both the same key. Free, no
/// account.
///
/// It stops at the species. A variety gets the key of the plain plant, and a
/// name that is only a genus gets none.
/// </summary>
public class GbifSpecies
{
    private const string MatchUrl = "https://api.gbif.org/v1/species/match?kingdom=Plantae&name=";

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<GbifSpecies> _logger;

    /// <summary>What it answered, including that it does not know. Failures are not kept.</summary>
    private readonly ConcurrentDictionary<string, long?> _known = new(StringComparer.OrdinalIgnoreCase);

    public GbifSpecies(IHttpClientFactory httpClientFactory, ILogger<GbifSpecies> logger)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
    }

    /// <summary>Null when it does not know the name, or did not answer.</summary>
    public async Task<long?> FindKeyAsync(string latinName)
    {
        if (_known.TryGetValue(latinName, out long? known))
        {
            return known;
        }

        try
        {
            HttpClient client = _httpClientFactory.CreateClient(nameof(GbifSpecies));

            await using Stream stream = await client.GetStreamAsync(MatchUrl + Uri.EscapeDataString(latinName));
            using JsonDocument document = await JsonDocument.ParseAsync(stream);

            long? key = document.RootElement.TryGetProperty("speciesKey", out JsonElement value) ? value.GetInt64() : null;

            _known[latinName] = key;

            return key;
        }
        catch (Exception ex)
        {
            // Down, slow or no internet. The caller compares the text as well.
            _logger.LogWarning(ex, "GBIF did not answer for {LatinName}", latinName);

            return null;
        }
    }
}
