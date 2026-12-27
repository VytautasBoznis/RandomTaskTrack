using RandomTaskTrack.Data.Models.Gear;
using RandomTaskTrack.Interfaces.Base;

namespace RandomTaskTrack.Interfaces.Repositories.Gear;

public interface IGearRepository
{
    Task<List<GearItem>> GetAllAsync(IUnitOfWork unitOfWork);
    Task<GearItem?> GetByIdAsync(Guid id, IUnitOfWork unitOfWork);
    Task CreateAsync(List<GearItem> items, IUnitOfWork unitOfWork);
    Task UpdateAsync(GearItem item, IUnitOfWork unitOfWork);
    Task<bool> DeleteAsync(Guid id, IUnitOfWork unitOfWork);

    Task AddPhotosAsync(List<GearPhoto> photos, IUnitOfWork unitOfWork);
    Task<GearPhoto?> GetPhotoAsync(Guid photoId, IUnitOfWork unitOfWork);

    /// <summary>The newest ones, with their bytes.</summary>
    Task<List<GearPhoto>> GetPhotosAsync(Guid itemId, int limit, IUnitOfWork unitOfWork);

    Task<bool> DeletePhotoAsync(Guid photoId, IUnitOfWork unitOfWork);
}
