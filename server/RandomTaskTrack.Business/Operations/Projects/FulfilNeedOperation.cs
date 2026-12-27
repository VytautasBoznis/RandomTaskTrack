using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Operations.Gear;
using RandomTaskTrack.Business.Projects;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Data.Request.Gear;
using RandomTaskTrack.Data.Request.Projects;
using RandomTaskTrack.Data.Response.Gear;
using RandomTaskTrack.Data.Response.Projects;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Projects;

namespace RandomTaskTrack.Business.Operations.Projects;

/// <summary>
/// "Got it": the thing goes into the gear and covers the need, both or neither.
/// </summary>
public class FulfilNeedOperation : BaseOperation<FulfilNeedRequest, FulfilNeedResponse>
{
    private readonly IProjectsRepository _projectsRepository;

    public FulfilNeedOperation(
        ILogger<FulfilNeedOperation> logger,
        IValidator<FulfilNeedRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IProjectsRepository projectsRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _projectsRepository = projectsRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<FulfilNeedResponse> Execute(FulfilNeedRequest request, IUnitOfWork unitOfWork)
    {
        Need need = await _projectsRepository.GetNeedAsync(request.Id, unitOfWork)
                    ?? throw new NotFoundException($"No need with id {request.Id}", ExceptionCodes.NEED_NOT_FOUND);

        CreateGearResponse created = await _operationFactory.Get<CreateGearOperation>().Run(
            new CreateGearRequest { Items = [request.Item], SessionUserData = request.SessionUserData },
            unitOfWork);

        NeedsList.Match(need, created.Items[0].Id);
        need.NotNeeded = false;

        await _projectsRepository.CorrectNeedAsync(need, unitOfWork);

        return new FulfilNeedResponse { Need = need };
    }
}
