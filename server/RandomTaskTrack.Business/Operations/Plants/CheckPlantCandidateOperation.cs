using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Data.Request.Plants;
using RandomTaskTrack.Data.Response.Plants;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Plants;

namespace RandomTaskTrack.Business.Operations.Plants;

/// <summary>
/// The closer look at one plant the finder came up with: the same lookup and the same
/// "what am I missing?" any wanted plant gets. Only for the ones somebody is interested
/// in, because it takes two answers from the AI.
/// </summary>
public class CheckPlantCandidateOperation : BaseOperation<CheckPlantCandidateRequest, CheckPlantCandidateResponse>
{
    private readonly IPlantsRepository _plantsRepository;

    public CheckPlantCandidateOperation(
        ILogger<CheckPlantCandidateOperation> logger,
        IValidator<CheckPlantCandidateRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
    }

    protected override async Task<CheckPlantCandidateResponse> Execute(CheckPlantCandidateRequest request, IUnitOfWork unitOfWork)
    {
        Plant plant = await _plantsRepository.GetByIdAsync(request.Id, unitOfWork)
                      ?? throw new NotFoundException($"No plant with id {request.Id}", ExceptionCodes.PLANT_NOT_FOUND);

        // Each saves its own answer, so when the second fails, asking again only pays
        // for the second.
        if (plant.ResearchedAt is null)
        {
            await _operationFactory.Get<ResearchPlantOperation>().Run(
                new ResearchPlantRequest { Id = plant.Id, SessionUserData = request.SessionUserData });
        }

        AskPlantNeedsResponse answer = await _operationFactory.Get<AskPlantNeedsOperation>().Run(
            new AskPlantNeedsRequest { Id = plant.Id, SessionUserData = request.SessionUserData });

        return new CheckPlantCandidateResponse { Plant = answer.Plant };
    }
}
