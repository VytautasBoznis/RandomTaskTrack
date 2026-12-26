using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Plants;
using RandomTaskTrack.Data.Dtos.Tasks;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Data.Request.Plants;
using RandomTaskTrack.Data.Response.Plants;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Plants;
using RandomTaskTrack.Interfaces.Services;

namespace RandomTaskTrack.Business.Operations.Plants;

/// <summary>
/// Confirms today's check-in for one plant. Whatever care is due has to be
/// answered first — done, skipped or moved — because a confirmed day that still
/// has a late watering on it would say nothing. With nothing due it is still
/// confirmed by hand: that somebody looked is the whole record.
/// </summary>
public class CheckInPlantOperation : BaseOperation<CheckInPlantRequest, CheckInPlantResponse>
{
    private readonly IPlantsRepository _plantsRepository;
    private readonly IClock _clock;

    public CheckInPlantOperation(
        ILogger<CheckInPlantOperation> logger,
        IValidator<CheckInPlantRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository,
        IClock clock) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
        _clock = clock;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<CheckInPlantResponse> Execute(CheckInPlantRequest request, IUnitOfWork unitOfWork)
    {
        Plant plant = await _plantsRepository.GetByIdAsync(request.PlantId, unitOfWork)
                      ?? throw new NotFoundException($"No plant with id {request.PlantId}", ExceptionCodes.PLANT_NOT_FOUND);

        if (plant.CheckinsFrom is null)
        {
            throw new BadRequestException(
                $"Daily check-ins are off for {plant.Name}.",
                ExceptionCodes.PLANT_CHECKINS_OFF);
        }

        DateOnly today = _clock.Today;
        List<TaskListItemDto> pending = await _plantsRepository.GetPendingTasksAsync([plant.Id], unitOfWork);
        int due = pending.Count(task => task.DueOn <= today);

        if (due > 0)
        {
            throw new BadRequestException(
                $"{plant.Name} still has {due} {(due == 1 ? "task" : "tasks")} due. Do, skip or move {(due == 1 ? "it" : "them")} first.",
                ExceptionCodes.PLANT_CHECKIN_TASKS_DUE);
        }

        await _plantsRepository.AddCheckInAsync(new PlantCheckIn
        {
            Id = Guid.NewGuid(),
            PlantId = plant.Id,
            CheckedOn = today,
            Note = request.Note?.Trim() ?? ""
        }, unitOfWork);

        return new CheckInPlantResponse
        {
            Plant = await PlantLoader.LoadAsync(plant.Id, _plantsRepository, unitOfWork)
        };
    }
}
