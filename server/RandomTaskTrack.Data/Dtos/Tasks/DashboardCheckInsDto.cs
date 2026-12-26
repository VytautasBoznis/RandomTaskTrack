namespace RandomTaskTrack.Data.Dtos.Tasks;

/// <summary>
/// Today's plant check-ins as one line on the board. A row per plant would bury
/// everything else, and the check-in itself happens on the plants tab.
/// </summary>
public class DashboardCheckInsDto
{
    /// <summary>Plants with daily check-ins on.</summary>
    public int Total { get; set; }

    /// <summary>How many of them have not been confirmed today.</summary>
    public int Left { get; set; }
}
