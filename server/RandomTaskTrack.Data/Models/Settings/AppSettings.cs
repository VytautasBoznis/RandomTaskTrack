namespace RandomTaskTrack.Data.Models.Settings;

/// <summary>The one row of settings, shared by the whole household.</summary>
public class AppSettings
{
    /// <summary>
    /// What goes in front of /plant/... on a pot label, without a trailing
    /// slash. Null means the address the browser is using.
    /// </summary>
    public string? LabelAddress { get; set; }
}
