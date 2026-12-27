namespace RandomTaskTrack.Data.Models.Constants;

/// <summary>What a job is doing. The UI reads these to know which button to
/// show as busy, so they are part of the API.</summary>
public static class AiJobKinds
{
    public const string PlantLookup = "plant-lookup";
    public const string PlantPhoto = "plant-photo";
    public const string PlantDiagnosis = "plant-diagnosis";
    public const string PlantSearch = "plant-search";
    public const string PlantNeeds = "plant-needs";
    public const string GearReading = "gear-reading";
    public const string ProjectNeeds = "project-needs";
    public const string LearningPlan = "learning-plan";
    public const string CredentialRenewal = "credential-renewal";
    public const string Chat = "chat";
}
