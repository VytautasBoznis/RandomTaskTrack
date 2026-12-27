using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Gear;
using RandomTaskTrack.Data.Request.Gear;
using RandomTaskTrack.Data.Response.Gear;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Gear;

namespace RandomTaskTrack.Business.Operations.Gear;

public class GetGearOperation : BaseOperation<GetGearRequest, GetGearResponse>
{
    private readonly IGearRepository _gearRepository;

    public GetGearOperation(
        ILogger<GetGearOperation> logger,
        IValidator<GetGearRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IGearRepository gearRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _gearRepository = gearRepository;
    }

    protected override async Task<GetGearResponse> Execute(GetGearRequest request, IUnitOfWork unitOfWork)
    {
        return new GetGearResponse
        {
            Items = (await _gearRepository.GetAllAsync(unitOfWork)).Select(GearMapper.ToDto).ToList()
        };
    }
}
