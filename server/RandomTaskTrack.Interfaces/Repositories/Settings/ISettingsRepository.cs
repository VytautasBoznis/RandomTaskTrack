using RandomTaskTrack.Data.Models.Settings;
using RandomTaskTrack.Interfaces.Base;

namespace RandomTaskTrack.Interfaces.Repositories.Settings;

public interface ISettingsRepository
{
    Task<AppSettings> GetAsync(IUnitOfWork unitOfWork);
    Task UpdateAsync(AppSettings settings, IUnitOfWork unitOfWork);
}
