using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Models.Ai;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Interfaces.Ai;
using RandomTaskTrack.Interfaces.Plants;

namespace RandomTaskTrack.Business.Plants;

/// <summary>
/// The lookup, as one completion — no tools of ours, no history, no
/// conversation to persist. Web search is on: a packet says "Sungold F1" and
/// nothing else, and the sowing depth for that cultivar is on the internet
/// rather than reliably in a model's memory.
///
/// The reply is asked for as JSON and parsed rather than routed through a tool
/// call, because the provider interface takes tool definitions but has no way
/// to *force* one: a model that answered in prose would need handling anyway,
/// so this handles it in the one place instead of pushing tool_choice through
/// IAiProvider for a single caller.
/// </summary>
public class AiPlantResearcher : IPlantResearcher
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web);

    /// <summary>A profile is a page of prose, not an essay. Enough headroom that
    /// a long answer finishes rather than being truncated into invalid JSON —
    /// and the answer is not all this pays for. Thinking counts against the same
    /// ceiling, and this model thinks before it writes, so a budget sized to the
    /// JSON alone gets spent before the JSON starts.</summary>
    private const int MaxTokens = 8000;

    /// <summary>For the longer questions of the finder. A ceiling costs nothing until
    /// it is reached.</summary>
    private const int FinderMaxTokens = 16000;

    /// <summary>More than the prompt asks for would be a list to scroll, not a choice.</summary>
    private const int MaxCandidates = 8;

    /// <summary>A stage read is two fields, but the thinking in front of them
    /// comes out of the same ceiling. At 500 it was spent before the answer
    /// began, and the photo stayed unlabelled.</summary>
    private const int StageMaxTokens = 6000;

    /// <summary>The same ceiling a learning plan gets. Weighing several photos
    /// against a care history is the most thinking anything here asks for.</summary>
    private const int DiagnosisMaxTokens = 16000;

    /// <summary>Enough for a course of three sprays with checks in between.</summary>
    private const int MaxTreatmentSteps = 8;

    /// <summary>Matches CreateTreatmentPlanRequestValidator.</summary>
    private const int MaxTreatmentDays = 365;

    /// <summary>Checks sent as history. Beyond that it is a different problem.</summary>
    private const int MaxHistory = 8;

    /// <summary>Watering weekly through repotting yearly covers everything a
    /// houseplant needs; the same bound the request validator applies.</summary>
    private const int MinIntervalDays = 1;
    private const int MaxIntervalDays = 365;

    /// <summary>Enough for water, feed, dust, turn, repot. Beyond that a plant
    /// is a full-time job and the schedule stops being read.</summary>
    private const int MaxCareTasks = 6;

    /// <summary>Sow, germinate, pot on, harden off, plant out, feed, harvest.</summary>
    private const int MaxSowingSteps = 8;

    /// <summary>They are read at every check-in, so only what stands out.</summary>
    private const int MaxQuirks = 3;

    /// <summary>Three years, matching CreateSowingPlanRequestValidator.</summary>
    private const int MaxDayOffset = 1095;

    private static readonly string[] AvailabilityLevels = ["easy", "medium", "hard", "theoretical"];

    /// <summary>Unknown is not on it: anything that is not one of these is.</summary>
    private static readonly string[] Severities = ["none", "mild", "serious", "deadly"];

    private const string WarningRules = """
        - `warnings`: always answer for cats, dogs and people, children included. `how` says how the harm happens (eaten, sap on skin, spines, pollen) and what it does. `severity` is the worst it realistically does: "mild" passes by itself, "serious" needs a vet or a doctor, "deadly" can kill.
        - Check `warnings` against a published source for the species, such as the ASPCA list or a poison centre. Use "none" only when such a source says it is harmless to that one. When you find nothing reliable, or cannot tell which plant it is and the candidates differ, use "unknown". Never read an absence of reports as harmless. When sources disagree, give the more cautious answer and say in `how` that they disagree.
        """;

    private const string SharedRules = $$"""
        Reply with a single JSON object and nothing else. No prose before or after it, no code fences.

        Rules:

        - Identify it as precisely as the evidence allows, and set `confidence` honestly. A wrong identification stated confidently gets a plant killed. If it fits several plants, name the most likely, say so in `reasoning`, and use "low" or "medium".
        - Search the web when you are not sure, and for anything cultivar-specific — sowing depths, spacings and days-to-harvest vary by variety and are printed on packets, not derivable from the species.
        - Every text field is one or two sentences. This is read on a wall tablet, standing up.
        - Metric units. Celsius.
        - Where the plant lives changes the answer — a north window is not a south one. Use the location you are given.
        - Leave a field as an empty string when you genuinely have nothing useful to say. Do not pad it.
        - `quirks`: up to three things that are unusual about this plant and that its owner would notice or should know when handling it, a few words each: "Folds its leaves when touched", "Drops its petals if handled". Not care advice, and nothing about poison. An empty list is a good answer for an ordinary plant.
        {{WarningRules}}
        """;

    private const string PlantPrompt = $$"""
        You identify plants from a photo and a short description by their owner, and write a care profile for them.

        The person describing the plant usually does not know what it is. Work from whatever they give you — a species name, the shape of the leaves, where it was bought, how it behaves, and the photo if there is one. The photo outranks the description when they disagree: people misremember what they were told at the garden centre.

        Use these keys exactly:

        {
          "speciesCommon": "Fiddle-leaf fig",
          "speciesLatin": "Ficus lyrata",
          "confidence": "high | medium | low",
          "reasoning": "Why you settled on that, and what would tell it apart from the likely alternatives. Empty when confidence is high.",
          "summary": "Two or three sentences on what the plant is and what it wants.",
          "light": "",
          "water": "How much, how often, and how to tell it is thirsty.",
          "humidity": "",
          "temperature": "",
          "soil": "",
          "feeding": "",
          "repotting": "",
          "quirks": ["Drops leaves when it is moved"],
          "warnings": {
            "cats": {"severity": "none | mild | serious | deadly | unknown", "how": "Eaten: burning mouth, drooling, vomiting."},
            "dogs": {"severity": "", "how": ""},
            "people": {"severity": "", "how": "Sap on skin: itching and a rash."}
          },
          "commonProblems": ["Yellow lower leaves usually means overwatering", "..."],
          "careTasks": [{"title": "Water", "intervalDays": 7, "notes": "Half as often from November to February."}]
        }

        `careTasks` is the actual schedule: two to five entries, watering first, each a real recurring job with a realistic interval in days. Put seasonal adjustments in `notes` rather than inventing a second task for winter.

        {{SharedRules}}
        """;

    /// <summary>For one that is not there yet: how to get it, and what to know first.</summary>
    private const string WantedPrompt = $$"""
        {{PlantPrompt}}

        The person does not have this plant yet. Add these keys to the object:

        {
          "availability": {"level": "easy | medium | hard | theoretical", "reason": "Every garden centre has it, from spring to autumn."},
          "restriction": ""
        }

        - `availability` is how hard it is to get one in the country you are given, and why. "easy": a grown plant from a local shop or market. "medium": seeds only, or an ordinary online order. "hard": specialist sellers, import paperwork, rarely in stock. "theoretical": no realistic way to get one. Search the web when you are not sure.
        - `restriction` is for a plant that is invasive or restricted there, or in the EU. One line: what the rule is, and how the plant spreads (seed, root fragments, cuttings), so it is clear what to contain. Otherwise an empty string. It is there to be known about. Do not argue against the plant, and do not let it change anything else in your answer.
        - You may be given what plant databases say. Check your answer against it. When a database disagrees with you about poison, give the more cautious answer. When it says the name is unknown, make sure that the plant exists before you describe it, and set `confidence` accordingly.
        """;

    private const string FinderPrompt = $$"""
        Someone describes the kind of plant they would like at home. You come up with 5 to 8 different plants that fit, the best fit first.

        Reply with a single JSON object and nothing else. No prose before or after it, no code fences. Use these keys exactly:

        {
          "candidates": [
            {
              "name": "Spider plant",
              "latinName": "Chlorophytum comosum",
              "why": "Trails from a shelf and puts up with a north window. Browns at the tips in dry air.",
              "warnings": {
                "cats": {"severity": "none | mild | serious | deadly | unknown", "how": "Eaten: may vomit."},
                "dogs": {"severity": "", "how": ""},
                "people": {"severity": "", "how": ""}
              }
            }
          ]
        }

        Rules:

        - Every plant has to meet everything they ask for. When few do, give fewer. When one only nearly does, say in `why` what it does not meet.
        - Offer variety: not three colours of one species, unless they ask for that.
        - Take what it is like at home into account, but their own words come first.
        - Leave out what they have or want already.
        - Never leave a plant out, move it down or warn against it because it is invasive, restricted or hard to get. That gets looked at later, and it is theirs to decide.
        - `latinName` is the full botanical name, with the cultivar when you mean one: "Monstera deliciosa 'Thai Constellation'". Only plants you are sure exist.
        - `why` is one or two short sentences: how it fits what they asked for, and its main drawback. This is read on a wall tablet, standing up. Metric units, Celsius.
        - Search the web when they ask for something you have to look up, such as safety for a pet.
        {{WarningRules}}
        """;

    private const string SeedPrompt = $$"""
        You are looking at a seed packet, or at what its owner could tell you about one, and you write the plan for growing it.

        **What you need from the photo is the variety name**, and anything else legible on it. Assume the photo is a phone snap of a foil sachet: the small print on the back will not be readable, and you should not pretend it is. Get the name, then look the rest up — sowing depth, spacing, germination time and days to harvest for that specific variety are published, and searching for them beats guessing from the species.

        If the packet names a cultivar ("Sungold F1", "Boltardy"), search for that cultivar. If you can only make out the crop, say so in `reasoning` and give the figures for the crop in general.

        Use these keys exactly:

        {
          "speciesCommon": "Tomato 'Sungold'",
          "speciesLatin": "Solanum lycopersicum",
          "confidence": "high | medium | low",
          "reasoning": "What you could and could not read, and where the numbers came from.",
          "summary": "Two or three sentences: what it is, what it tastes like or looks like, how hard it is.",
          "light": "",
          "water": "",
          "humidity": "",
          "temperature": "Germination temperature as well as growing temperature.",
          "soil": "",
          "feeding": "",
          "repotting": "Potting on, for something raised in modules.",
          "quirks": ["Fruit splits after heavy rain"],
          "warnings": {
            "cats": {"severity": "none | mild | serious | deadly | unknown", "how": "Leaves and stems eaten: upset stomach."},
            "dogs": {"severity": "", "how": ""},
            "people": {"severity": "", "how": ""}
          },
          "commonProblems": ["Leggy seedlings mean not enough light", "..."],
          "careTasks": [{"title": "Water", "intervalDays": 3, "notes": "Seedlings dry out faster than established plants."}],
          "sowing": {
            "method": "Sow indoors in modules, two seeds per cell, thin to the stronger.",
            "sowWindow": "March to early May",
            "sowDepthMm": 6,
            "spacingCm": 45,
            "germinationDays": 10,
            "daysToHarvest": 100,
            "startIndoors": true,
            "notes": "Needs warmth to germinate — a windowsill above a radiator is enough.",
            "steps": [
              {"title": "Sow", "dayOffset": 0, "notes": "6mm deep, two per module."},
              {"title": "Expect germination", "dayOffset": 10, "notes": "Thin to the stronger seedling."},
              {"title": "Pot on", "dayOffset": 28, "notes": "Into 9cm pots once two true leaves are up."},
              {"title": "Harden off", "dayOffset": 56, "notes": "A week of days outside before planting out."},
              {"title": "Plant out", "dayOffset": 63, "notes": "45cm apart, after the last frost."},
              {"title": "First harvest expected", "dayOffset": 100, "notes": ""}
            ]
          }
        }

        `sowing.steps` is the plan, as offsets in days from whichever day it actually gets sown — `dayOffset` 0 is the sowing itself. Give the real chain for this crop: some are direct-sown and never potted on, some are transplanted twice. Every step must be something a person does (or watches for) on a day.

        `careTasks` is what it needs repeatedly once it is up, as intervals in days.

        {{SharedRules}}
        """;

    private const string StagePrompt = """
        You are shown a photo of a plant that someone is tracking, and told what it is.

        Say what stage it has reached, and how it looks. Reply with a single JSON object and nothing else:

        {
          "stage": "Two or three words — 'first true leaves', 'starting to flower', 'dormant'.",
          "note": "One sentence: how it is doing, and what is coming next. Say plainly if something looks wrong — yellowing, stretching for light, dry soil, pests."
        }

        Be specific to what you can actually see. If the photo is too dark or too blurry to judge, say that in `note` and leave `stage` empty rather than guessing.
        """;

    private const string DiagnosisPrompt = """
        You diagnose what is wrong with someone's plant and tell them how to fix it. They are not a gardener: they noticed something and do not know what it is or what to do.

        You get photos when there are any, what they have noticed, how the plant is looked after, and any earlier checks. Use all of it. Most houseplant trouble is watering, light or roots rather than a pest or a disease, and the care record is often better evidence than the leaf.

        Reply with a single JSON object and nothing else. No prose before or after it, no code fences. Use these keys exactly:

        {
          "status": "healthy | watch | sick",
          "diagnosis": "A few words: 'Spider mites', 'Overwatering, early root rot', 'Normal old-leaf drop'.",
          "confidence": "high | medium | low",
          "explanation": "What is going on and why it happened, in plain words.",
          "evidence": "What you can see or were told that points there, and the likeliest alternative if there is one.",
          "trend": "better | same | worse, compared with the earlier checks. Empty string when there are none.",
          "toConfirm": "The one or two things to go and look at that would settle it: 'Slide it out of the pot. Firm white roots mean this is wrong, brown mushy ones confirm it.' Empty string when you are sure.",
          "steps": [
            {"title": "Move it away from the other plants", "dayOffset": 0, "notes": "Mites walk. Two metres is enough."},
            {"title": "First neem spray", "dayOffset": 0, "notes": "5 ml neem oil and a drop of washing-up liquid per litre. Undersides too. In the evening."},
            {"title": "Second neem spray", "dayOffset": 7, "notes": "This one gets what has hatched since."},
            {"title": "Photograph it again", "dayOffset": 14, "notes": "Same leaf, so the two can be compared."}
          ],
          "avoid": ["Feeding it before there is new growth."]
        }

        Rules:

        - `status`: "sick" needs acting on now, "watch" may turn into something, "healthy" is fine. Something harmless is "healthy", and saying so plainly is a good answer. Do not invent a problem because you were asked for one.
        - Set `confidence` honestly. Many causes look alike in a photo, and the wrong treatment can kill what the problem would not have. When unsure, make the first steps ones that are safe either way, and use `toConfirm`.
        - `steps` become dated tasks. `dayOffset` counts days from today. Order them, most urgent first. Each is one thing a person does on one day, with amounts and how to do it in `notes`. Write a repeat as its own step with its own title. When it is not healthy, end with a step to photograph it again. Leave the list empty when there is nothing to do.
        - Do not repeat a step that is listed as still on the board. If an earlier treatment did not work, say so and change it rather than prescribing it again.
        - When the regular care is the cause, say which schedule to change and to what.
        - Prefer what a household has or a garden centre sells. Say so when a treatment is unsafe around pets or children.
        - Search the web when you do not recognise it, or to check a dose.
        - If the photos are too dark, blurry or distant to judge, say so, use "low", and say in `toConfirm` what to photograph.
        - Every text field is one to three short sentences. This is read on a wall tablet, standing up. Metric units, Celsius.
        """;

    private readonly IAiProvider _provider;
    private readonly ILogger<AiPlantResearcher> _logger;

    public AiPlantResearcher(IAiProvider provider, ILogger<AiPlantResearcher> logger)
    {
        _provider = provider;
        _logger = logger;
    }

    public async Task<PlantResearchResult> ResearchAsync(PlantResearchQuestion question, CancellationToken cancellationToken)
    {
        bool isSeed = question.Kind == PlantKind.SeedPacket;
        bool isWanted = IsWanted(question.Kind);

        var request = new AiRequest
        {
            SystemPrompt = isSeed ? SeedPrompt : isWanted ? WantedPrompt : PlantPrompt,
            MaxTokens = isWanted ? FinderMaxTokens : MaxTokens,
            AllowWebSearch = true,
            Messages = [BuildQuestion(question)]
        };

        AiResponse response = await CompleteAsync(request, cancellationToken);

        PlantProfile profile = Parse<PlantProfile>(response.Content);

        profile.Confidence = profile.Confidence.Trim().ToLowerInvariant();
        profile.CareTasks = CleanCareTasks(profile.CareTasks);
        profile.Quirks = (profile.Quirks ?? []).Select(Tidy).Where(quirk => quirk != "").Take(MaxQuirks).ToList();
        profile.Warnings = Clean(profile.Warnings);
        profile.Availability = isWanted ? Clean(profile.Availability) : null;
        profile.Restriction = isWanted ? Tidy(profile.Restriction) : "";
        profile.Sowing = isSeed ? CleanSowing(profile.Sowing) : null;

        return new PlantResearchResult { Profile = profile, Model = response.Model };
    }

    public async Task<PlantSearchResult> SuggestAsync(PlantSearchQuestion question, CancellationToken cancellationToken)
    {
        var builder = new StringBuilder();

        builder.AppendLine($"I am looking for: {question.Query}");

        AppendIfAny(builder, "What it is like at home", question.HomeConditions);
        AppendIfAny(builder, "I live in", question.Country);
        AppendList(builder, "I have or want these already:", question.Known);

        var request = new AiRequest
        {
            SystemPrompt = FinderPrompt,
            MaxTokens = FinderMaxTokens,
            AllowWebSearch = true,
            Messages = [AiMessage.FromUser(builder.ToString())]
        };

        AiResponse response = await CompleteAsync(request, cancellationToken);

        List<PlantCandidate> candidates = (Parse<PlantSearchResult>(response.Content).Candidates ?? [])
            .Where(candidate => !string.IsNullOrWhiteSpace(candidate.Name) && !string.IsNullOrWhiteSpace(candidate.LatinName))
            .Take(MaxCandidates)
            .Select(candidate => new PlantCandidate
            {
                Name = candidate.Name.Trim(),
                LatinName = candidate.LatinName.Trim(),
                Why = Tidy(candidate.Why),
                Warnings = Clean(candidate.Warnings)
            })
            .ToList();

        if (candidates.Count == 0)
        {
            throw new AiProviderException(
                "The AI came up with no plants for that.",
                ExceptionCodes.PLANT_RESEARCH_FAILED,
                "Try again, or ask for a little less at once.");
        }

        return new PlantSearchResult { Candidates = candidates, Model = response.Model };
    }

    public async Task<PlantStageRead> ReadStageAsync(Plant what, AiImage image, CancellationToken cancellationToken)
    {
        var request = new AiRequest
        {
            SystemPrompt = StagePrompt,
            MaxTokens = StageMaxTokens,

            // No search here: the question is about this photo, not about the
            // species, and a search would double the cost of every upload.
            Messages = [AiMessage.FromUser(DescribeForStage(what), [image])]
        };

        AiResponse response = await CompleteAsync(request, cancellationToken);

        PlantStageRead read = Parse<PlantStageRead>(response.Content);

        read.Stage = read.Stage.Trim();
        read.Note = read.Note.Trim();

        return read;
    }

    public async Task<PlantHealthResult> DiagnoseAsync(PlantHealthQuestion question, CancellationToken cancellationToken)
    {
        List<AiImage> images = [.. question.Images, .. question.EarlierImages];

        var request = new AiRequest
        {
            SystemPrompt = DiagnosisPrompt,
            MaxTokens = DiagnosisMaxTokens,
            AllowWebSearch = true,
            Messages = [AiMessage.FromUser(DescribeForDiagnosis(question), images)]
        };

        AiResponse response = await CompleteAsync(request, cancellationToken);

        return new PlantHealthResult
        {
            Analysis = Clean(Parse<PlantHealthAnalysis>(response.Content)),
            Model = response.Model
        };
    }

    private async Task<AiResponse> CompleteAsync(AiRequest request, CancellationToken cancellationToken)
    {
        // A provider failure (no key, provider down) is already an
        // AiProviderException and travels up as one — the caller decides
        // whether that is fatal.
        AiResponse response = await _provider.CompleteAsync(request, cancellationToken);

        if (response.StopReason == AiStopReason.Refusal)
        {
            throw new AiProviderException(
                "The lookup declined to answer.",
                ExceptionCodes.PLANT_RESEARCH_FAILED);
        }

        // Cut off mid-answer, or before it. Parse would call that an unreadable
        // shape and suggest asking again, which buys the same thing twice.
        if (response.StopReason == AiStopReason.MaxTokens)
        {
            _logger.LogWarning(
                "Plant lookup hit its {Ceiling}-token ceiling after {Output} output tokens",
                request.MaxTokens,
                response.Usage.OutputTokens);

            throw new AiProviderException(
                "The answer ran past the length it is allowed.",
                ExceptionCodes.PLANT_RESEARCH_FAILED);
        }

        return response;
    }

    private static AiMessage BuildQuestion(PlantResearchQuestion question)
    {
        var builder = new StringBuilder();

        builder.AppendLine(question.Kind switch
        {
            PlantKind.SeedPacket => "This is a seed packet I have not sown yet.",
            PlantKind.Wanted or PlantKind.Candidate => "This is a plant I want to get. I do not have it yet.",
            _ => "This is a plant I have."
        });

        builder.AppendLine($"I call it: {question.Name}");

        AppendIfAny(builder, "Its Latin name", question.LatinName);

        if (!string.IsNullOrWhiteSpace(question.Location))
        {
            builder.AppendLine($"{(IsWanted(question.Kind) ? "Where it would live" : "Where it lives")}: {question.Location}");
        }

        // Falls back to the name when there is nothing else — for "Monstera" in
        // the name box that is the whole question, and asking for a description
        // twice would be the wrong thing to insist on.
        builder.AppendLine(string.IsNullOrWhiteSpace(question.Description)
            ? "That is all I can tell you about it."
            : $"What I know about it: {question.Description}");

        if (IsWanted(question.Kind))
        {
            AppendIfAny(builder, "Where I would buy it", question.Country);
        }

        if (question.Facts is { } facts)
        {
            AppendIfAny(builder, "It used to be called", facts.OldName);
            AppendList(builder, "What plant databases say about it:",
                facts.NameUnknown ? [.. facts.Found, "GBIF: does not know this name."] : facts.Found);
        }

        return question.Image is null
            ? AiMessage.FromUser(builder.ToString())
            : AiMessage.FromUser(builder.ToString(), [question.Image]);
    }

    /// <summary>Not there yet, whether they have decided on it or not.</summary>
    private static bool IsWanted(PlantKind kind) => kind is PlantKind.Wanted or PlantKind.Candidate;

    private static string DescribeForStage(Plant what)
    {
        var builder = new StringBuilder();

        builder.AppendLine($"This is: {what.Name}");

        if (!string.IsNullOrWhiteSpace(what.Species))
        {
            builder.AppendLine($"Species: {what.Species}{(string.IsNullOrWhiteSpace(what.LatinName) ? "" : $" ({what.LatinName})")}");
        }

        if (!string.IsNullOrWhiteSpace(what.Location))
        {
            builder.AppendLine($"Where it lives: {what.Location}");
        }

        builder.AppendLine("How is it doing?");

        return builder.ToString();
    }

    private static string DescribeForDiagnosis(PlantHealthQuestion question)
    {
        Plant plant = question.Plant;
        var builder = new StringBuilder();

        builder.AppendLine($"Today is {question.Check.CheckedOn:yyyy-MM-dd}.");
        builder.AppendLine($"The plant: {plant.Name}");

        AppendIfAny(builder, "Species", string.Join(", ", new[] { plant.Species, plant.LatinName }.Where(name => !string.IsNullOrWhiteSpace(name))));
        AppendIfAny(builder, "Where it lives", plant.Location);
        AppendIfAny(builder, "Had it since", plant.AcquiredOn?.ToString("yyyy-MM-dd"));
        AppendIfAny(builder, "My notes on it", plant.Notes);

        // The images arrive as one run with no captions, so which is which has
        // to be said here.
        builder.AppendLine();
        builder.AppendLine(question.Images.Count == 0
            ? "There are no new photos with this."
            : $"The first {question.Images.Count} photo(s) are how it looks now.");

        if (question.EarlierImages.Count > 0)
        {
            builder.AppendLine($"The last {question.EarlierImages.Count} photo(s) are from {question.EarlierOn:yyyy-MM-dd}, for comparison only.");
        }

        AppendList(builder, "Regular care it is scheduled for:", question.Schedule.Select(recurrence =>
            $"{recurrence.Title}{(recurrence.IntervalDays is null ? "" : $", every {recurrence.IntervalDays} days")}{(recurrence.IsActive ? "" : " (paused)")}"));

        AppendList(builder, "Care in the last month, newest first:", question.RecentCare.Select(task =>
            $"{task.CompletedAt:yyyy-MM-dd} {task.Title}: {(task.Status == TaskItemStatus.Skipped ? "skipped" : "done")}"));

        AppendList(builder, "Still on the board, not done yet:", question.Pending.Select(task =>
            $"{task.DueOn:yyyy-MM-dd} {task.Title}"));

        AppendList(builder, "Earlier checks, oldest first:", question.History.TakeLast(MaxHistory).Select(DescribeCheck));

        builder.AppendLine();
        builder.AppendLine(string.IsNullOrWhiteSpace(question.Check.Comment)
            ? "What is wrong with it, and what do I do?"
            : $"What I have noticed: {question.Check.Comment}");

        return builder.ToString();
    }

    private static string DescribeCheck(PlantHealthCheckDto check)
    {
        var parts = new List<string>();

        if (check.Status is not null)
        {
            parts.Add(check.Status.Value.ToString().ToLowerInvariant());
        }

        if (!string.IsNullOrWhiteSpace(check.Comment))
        {
            parts.Add($"I said: {check.Comment}");
        }

        if (check.Analysis is not null)
        {
            parts.Add($"you said: {check.Analysis.Diagnosis} ({check.Analysis.Confidence} confidence)");

            if (check.Analysis.Steps.Count > 0)
            {
                string steps = string.Join("; ", check.Analysis.Steps.Select(step => $"day {step.DayOffset} {step.Title}"));

                parts.Add($"you suggested{(check.PlannedAt is null ? " (I did not schedule it)" : "")}: {steps}");
            }
        }

        return $"{check.CheckedOn:yyyy-MM-dd} {string.Join(". ", parts)}";
    }

    private static void AppendIfAny(StringBuilder builder, string label, string? value)
    {
        if (!string.IsNullOrWhiteSpace(value))
        {
            builder.AppendLine($"{label}: {value}");
        }
    }

    private static void AppendList(StringBuilder builder, string heading, IEnumerable<string> lines)
    {
        string[] all = lines.ToArray();

        if (all.Length == 0)
        {
            return;
        }

        builder.AppendLine();
        builder.AppendLine(heading);

        foreach (string line in all)
        {
            builder.AppendLine($"- {line}");
        }
    }

    private T Parse<T>(string? content) where T : new()
    {
        string json = ExtractJson(content);

        try
        {
            return JsonSerializer.Deserialize<T>(json, Options)
                   ?? throw new AiProviderException(
                       "The lookup came back empty.",
                       ExceptionCodes.PLANT_RESEARCH_FAILED);
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "Plant lookup returned something that was not {Shape}", typeof(T).Name);

            throw new AiProviderException(
                "The lookup came back in a shape this app could not read.",
                ExceptionCodes.PLANT_RESEARCH_FAILED,
                "Try again — the same question usually works on a second ask.");
        }
    }

    /// <summary>
    /// Models fence JSON in markdown often enough to be worth handling rather
    /// than failing on, and a search-backed answer sometimes arrives with a
    /// sentence in front of it. Anything outside the outermost braces is dropped.
    /// </summary>
    internal static string ExtractJson(string? content)
    {
        string text = (content ?? string.Empty).Trim();

        int start = text.IndexOf('{');
        int end = text.LastIndexOf('}');

        return start >= 0 && end > start ? text[start..(end + 1)] : text;
    }

    /// <summary>
    /// These become recurrences, and a recurrence with a zero interval is a
    /// constraint violation rather than a bad suggestion. Clamped here so a
    /// stray value costs a sensible schedule, not a failed save.
    /// </summary>
    private static List<PlantCareTask> CleanCareTasks(List<PlantCareTask> tasks) =>
        tasks.Where(task => !string.IsNullOrWhiteSpace(task.Title))
             .Select(task => new PlantCareTask
             {
                 Title = task.Title.Trim(),
                 IntervalDays = Math.Clamp(task.IntervalDays, MinIntervalDays, MaxIntervalDays),
                 Notes = task.Notes.Trim()
             })
             .Take(MaxCareTasks)
             .ToList();

    /// <summary>
    /// Same job for a diagnosis, plus the nulls: a model with nothing to say
    /// under `avoid` sends null about as often as an empty list, and the card
    /// reads every one of these fields.
    /// </summary>
    private static PlantHealthAnalysis Clean(PlantHealthAnalysis analysis) => new()
    {
        Status = Tidy(analysis.Status).ToLowerInvariant(),
        Diagnosis = Tidy(analysis.Diagnosis),
        Confidence = Tidy(analysis.Confidence).ToLowerInvariant(),
        Explanation = Tidy(analysis.Explanation),
        Evidence = Tidy(analysis.Evidence),
        Trend = Tidy(analysis.Trend).ToLowerInvariant(),
        ToConfirm = Tidy(analysis.ToConfirm),
        Steps = (analysis.Steps ?? [])
            .Where(step => !string.IsNullOrWhiteSpace(step.Title))
            .Select(step => new PlantTreatmentStep
            {
                Title = step.Title.Trim(),
                DayOffset = Math.Clamp(step.DayOffset, 0, MaxTreatmentDays),
                Notes = Tidy(step.Notes)
            })
            .OrderBy(step => step.DayOffset)
            .Take(MaxTreatmentSteps)
            .ToList(),
        Avoid = (analysis.Avoid ?? []).Where(line => !string.IsNullOrWhiteSpace(line)).ToList()
    };

    private static PlantWarnings Clean(PlantWarnings? warnings) => new()
    {
        Cats = Clean(warnings?.Cats),
        Dogs = Clean(warnings?.Dogs),
        People = Clean(warnings?.People)
    };

    /// <summary>Null when it is not one of the four: then nothing is known about it.</summary>
    private static PlantAvailability? Clean(PlantAvailability? availability)
    {
        string level = Tidy(availability?.Level).ToLowerInvariant();

        return AvailabilityLevels.Contains(level)
            ? new PlantAvailability { Level = level, Reason = Tidy(availability?.Reason) }
            : null;
    }

    /// <summary>An answer that is missing or unreadable is "unknown", never "none".</summary>
    private static PlantHarm Clean(PlantHarm? harm)
    {
        string severity = Tidy(harm?.Severity).ToLowerInvariant();

        return new PlantHarm
        {
            Severity = Severities.Contains(severity) ? severity : PlantHarm.UNKNOWN,
            How = Tidy(harm?.How)
        };
    }

    private static string Tidy(string? text) => (text ?? "").Trim();

    /// <summary>Same job for the sowing plan, whose steps become dated tasks.</summary>
    private static PlantSowing? CleanSowing(PlantSowing? sowing)
    {
        if (sowing is null)
        {
            return null;
        }

        sowing.Steps = sowing.Steps
            .Where(step => !string.IsNullOrWhiteSpace(step.Title))
            .Select(step => new PlantSowingStep
            {
                Title = step.Title.Trim(),
                DayOffset = Math.Clamp(step.DayOffset, 0, MaxDayOffset),
                Notes = step.Notes.Trim()
            })
            .OrderBy(step => step.DayOffset)
            .Take(MaxSowingSteps)
            .ToList();

        return sowing;
    }
}
