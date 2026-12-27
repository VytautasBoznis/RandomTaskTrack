using RandomTaskTrack.Data.Models.Ai;
using RandomTaskTrack.Data.Models.Gear;

namespace RandomTaskTrack.Interfaces.Gear;

/// <summary>"Here is a bag I have. What is it, what is in it, how do I use it?"</summary>
public interface IGearReader
{
    Task<GearReadingResult> ReadAsync(GearItem item, List<AiImage> images, CancellationToken cancellationToken);
}
