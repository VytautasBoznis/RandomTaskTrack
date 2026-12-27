using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Projects;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Data.Request.Projects;
using RandomTaskTrack.Data.Response.Projects;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Gear;
using RandomTaskTrack.Interfaces.Repositories.Projects;

namespace RandomTaskTrack.Business.Operations.Projects;

/// <summary>The owner's word on a need. Asking the AI again does not undo it.</summary>
public class CorrectNeedOperation : BaseOperation<CorrectNeedRequest, CorrectNeedResponse>
{
    private readonly IProjectsRepository _projectsRepository;
    private readonly IGearRepository _gearRepository;

    public CorrectNeedOperation(
        ILogger<CorrectNeedOperation> logger,
        IValidator<CorrectNeedRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IProjectsRepository projectsRepository,
        IGearRepository gearRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _projectsRepository = projectsRepository;
        _gearRepository = gearRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<CorrectNeedResponse> Execute(CorrectNeedRequest request, IUnitOfWork unitOfWork)
    {
        Need need = await _projectsRepository.GetNeedAsync(request.Id, unitOfWork)
                    ?? throw new NotFoundException($"No need with id {request.Id}", ExceptionCodes.NEED_NOT_FOUND);

        if (request.GearId is { } gearId && await _gearRepository.GetByIdAsync(gearId, unitOfWork) is null)
        {
            throw new NotFoundException($"No gear with id {gearId}", ExceptionCodes.GEAR_NOT_FOUND);
        }

        NeedsList.Match(need, request.GearId);
        need.NotNeeded = request.NotNeeded;

        await _projectsRepository.CorrectNeedAsync(need, unitOfWork);

        return new CorrectNeedResponse { Need = need };
    }
}
