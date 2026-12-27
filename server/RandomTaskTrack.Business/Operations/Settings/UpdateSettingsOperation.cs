using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Data.Models.Settings;
using RandomTaskTrack.Data.Request.Settings;
using RandomTaskTrack.Data.Response.Settings;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Settings;

namespace RandomTaskTrack.Business.Operations.Settings;

public class UpdateSettingsOperation : BaseOperation<UpdateSettingsRequest, UpdateSettingsResponse>
{
    private readonly ISettingsRepository _settingsRepository;

    public UpdateSettingsOperation(
        ILogger<UpdateSettingsOperation> logger,
        IValidator<UpdateSettingsRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        ISettingsRepository settingsRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _settingsRepository = settingsRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<UpdateSettingsResponse> Execute(UpdateSettingsRequest request, IUnitOfWork unitOfWork)
    {
        AppSettings settings = await _settingsRepository.GetAsync(unitOfWork);

        if (request.LabelAddress is not null)
        {
            string address = request.LabelAddress.Trim().TrimEnd('/');

            settings.LabelAddress = address == "" ? null : address;
        }

        settings.HomeConditions = request.HomeConditions?.Trim() ?? settings.HomeConditions;
        settings.Country = request.Country?.Trim() ?? settings.Country;

        await _settingsRepository.UpdateAsync(settings, unitOfWork);

        return new UpdateSettingsResponse { Settings = settings };
    }
}
