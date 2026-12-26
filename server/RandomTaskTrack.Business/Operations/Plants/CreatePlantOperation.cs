using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Plants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Data.Request.Plants;
using RandomTaskTrack.Data.Response.Plants;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Plants;
using RandomTaskTrack.Interfaces.Services;

namespace RandomTaskTrack.Business.Operations.Plants;

/// <summary>
/// Adds a plant, and its first photo when there is one. Only that: the lookup
/// that follows takes minutes and may fail, and neither should be able to cost
/// anyone the plant they just typed in. PlantsController starts it as a job.
/// </summary>
public class CreatePlantOperation : BaseOperation<CreatePlantRequest, CreatePlantResponse>
{
    private readonly IPlantsRepository _plantsRepository;
    private readonly IClock _clock;

    public CreatePlantOperation(
        ILogger<CreatePlantOperation> logger,
        IValidator<CreatePlantRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository,
        IClock clock) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
        _clock = clock;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<CreatePlantResponse> Execute(CreatePlantRequest request, IUnitOfWork unitOfWork)
    {
        var plant = new Plant
        {
            Id = Guid.NewGuid(),
            Kind = request.Kind,
            Name = request.Name.Trim(),
            Location = request.Location,
            LatinName = request.LatinName,
            AcquiredOn = request.AcquiredOn,
            CheckinsFrom = request.Kind == PlantKind.Plant ? _clock.Today : null,
            Notes = request.Notes ?? "",
            Description = request.Description?.Trim() ?? ""
        };

        await _plantsRepository.CreateAsync(plant, unitOfWork);

        if (!string.IsNullOrEmpty(request.ImageBase64))
        {
            await _plantsRepository.AddPhotoAsync(new PlantPhoto
            {
                Id = Guid.NewGuid(),
                PlantId = plant.Id,
                Image = Convert.FromBase64String(request.ImageBase64),
                MediaType = request.MediaType!,

                // The lookup is about to look at this one, so it is not sent a
                // second time for a stage read. It is simply where the plant
                // started.
                Stage = plant.Kind == PlantKind.SeedPacket ? "Packet" : "As added",
                Note = "",
                TakenOn = _clock.Today
            }, unitOfWork);
        }

        return new CreatePlantResponse
        {
            Plant = await PlantLoader.LoadAsync(plant.Id, _plantsRepository, unitOfWork)
        };
    }
}
