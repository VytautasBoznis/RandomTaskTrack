namespace RandomTaskTrack.Data.Models.Settings;

/// <summary>The one row of settings, shared by the whole household.</summary>
public class AppSettings
{
    /// <summary>
    /// What goes in front of /plant/... on a pot label, without a trailing
    /// slash. Null means the address the browser is using.
    /// </summary>
    public string? LabelAddress { get; set; }

    /// <summary>What it is like at home: "19-22 °C, 35% humidity in winter".</summary>
    public string HomeConditions { get; set; } = "";

    /// <summary>Where plants are bought. Decides how hard one is to get.</summary>
    public string Country { get; set; } = "";
}
