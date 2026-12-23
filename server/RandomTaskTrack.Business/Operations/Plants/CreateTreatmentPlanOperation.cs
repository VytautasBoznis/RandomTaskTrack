using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Plants;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Data.Models.Tasks;
using RandomTaskTrack.Data.Request.Plants;
using RandomTaskTrack.Data.Response.Plants;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Domains;
using RandomTaskTrack.Interfaces.Repositories.Plants;
using RandomTaskTrack.Interfaces.Repositories.Tasks;
using RandomTaskTrack.Interfaces.Services;

namespace RandomTaskTrack.Business.Operations.Plants;

/// <summary>
/// Puts the chosen steps of a diagnosis on the board as dated one-off tasks,
/// counted from today. A treatment ends, so none of it is a recurrence — three
/// sprays are three tasks.
///
/// Once per check: the check is marked as planned in the same transaction, and
/// a second press finds the mark and adds nothing.
/// </summary>
public class CreateTreatmentPlanOperation : BaseOperation<CreateTreatmentPlanRequest, CreateTreatmentPlanResponse>
{
    private readonly IPlantsRepository _plantsRepository;
    private readonly ITasksRepository _tasksRepository;
    private readonly IDomainsRepository _domainsRepository;
    private readonly IClock _clock;

    public CreateTreatmentPlanOperation(
        ILogger<CreateTreatmentPlanOperation> logger,
        IValidator<CreateTreatmentPlanRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository,
        ITasksRepository tasksRepository,
        IDomainsRepository domainsRepository,
        IClock clock) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
        _tasksRepository = tasksRepository;
        _domainsRepository = domainsRepository;
        _clock = clock;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<CreateTreatmentPlanResponse> Execute(CreateTreatmentPlanRequest request, IUnitOfWork unitOfWork)
    {
        PlantHealthCheck check = await _plantsRepository.GetHealthCheckAsync(request.CheckId, unitOfWork)
                                 ?? throw new NotFoundException($"No health check with id {request.CheckId}", ExceptionCodes.PLANT_HEALTH_CHECK_NOT_FOUND);

        Plant plant = await _plantsRepository.GetByIdAsync(check.PlantId, unitOfWork)
                      ?? throw new NotFoundException($"No plant with id {check.PlantId}", ExceptionCodes.PLANT_NOT_FOUND);

        TaskDomain domain = await _domainsRepository.GetByCodeAsync(DomainCodes.Plants, unitOfWork)
                            ?? throw new NotFoundException($"No '{DomainCodes.Plants}' domain to file the treatment under.", ExceptionCodes.DOMAIN_NOT_FOUND);

        int created = 0;

        if (await _plantsRepository.MarkHealthCheckPlannedAsync(check.Id, unitOfWork))
        {
            foreach (PlantTreatmentStep step in request.Steps)
            {
                await _tasksRepository.CreateAsync(new TaskItem
                {
                    Id = Guid.NewGuid(),
                    DomainId = domain.Id,
                    Title = $"{step.Title} — {plant.Name}",
                    Notes = string.IsNullOrWhiteSpace(step.Notes) ? null : step.Notes,
                    Data = PlantMapper.PayloadFor(plant.Id, step.Title),
                    DueOn = _clock.Today.AddDays(step.DayOffset),
                    Status = TaskItemStatus.Pending
                }, unitOfWork);

                created++;
            }
        }

        return new CreateTreatmentPlanResponse
        {
            Plant = await PlantLoader.LoadAsync(plant.Id, _plantsRepository, unitOfWork),
            CreatedTaskCount = created
        };
    }
}
