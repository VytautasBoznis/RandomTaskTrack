using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Data.Request.Settings;
using RandomTaskTrack.Data.Response.Settings;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Settings;

namespace RandomTaskTrack.Business.Operations.Settings;

public class GetSettingsOperation : BaseOperation<GetSettingsRequest, GetSettingsResponse>
{
    private readonly ISettingsRepository _settingsRepository;

    public GetSettingsOperation(
        ILogger<GetSettingsOperation> logger,
        IValidator<GetSettingsRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        ISettingsRepository settingsRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _settingsRepository = settingsRepository;
    }

    protected override async Task<GetSettingsResponse> Execute(GetSettingsRequest request, IUnitOfWork unitOfWork)
    {
        return new GetSettingsResponse
        {
            Settings = await _settingsRepository.GetAsync(unitOfWork)
        };
    }
}
