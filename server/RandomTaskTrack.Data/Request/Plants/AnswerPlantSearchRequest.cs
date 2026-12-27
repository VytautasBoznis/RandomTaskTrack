using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Plants;

/// <summary>Has the AI come up with plants for a search, and the databases check them.</summary>
public class AnswerPlantSearchRequest : AuthenticatedRequest
{
    public Guid Id { get; set; }
}
