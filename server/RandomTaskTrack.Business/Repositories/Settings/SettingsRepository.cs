using Dapper;
using RandomTaskTrack.Data.Models.Settings;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Settings;

namespace RandomTaskTrack.Business.Repositories.Settings;

/// <summary>The migration puts the one row there, so there is nothing to insert.</summary>
public class SettingsRepository : ISettingsRepository
{
    public async Task<AppSettings> GetAsync(IUnitOfWork unitOfWork)
    {
        return await unitOfWork.Connection.QuerySingleAsync<AppSettings>(
            "SELECT label_address, home_conditions, country FROM tracker.app_settings",
            transaction: unitOfWork.Transaction);
    }

    public async Task UpdateAsync(AppSettings settings, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"UPDATE tracker.app_settings
              SET label_address   = @LabelAddress,
                  home_conditions = @HomeConditions,
                  country         = @Country,
                  updated_at      = now()",
            settings,
            unitOfWork.Transaction);
    }
}
