using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Plants;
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
/// Adds a photo, which is how a stage gets recorded — the two are one act, so
/// there is no separate "mark a stage" anywhere.
///
/// Saves and nothing more. What the photo shows is asked afterwards, as a job
/// (see ReadPlantPhotoOperation): it is worth keeping whether or not anything
/// could be said about it.
/// </summary>
public class AddPlantPhotoOperation : BaseOperation<AddPlantPhotoRequest, AddPlantPhotoResponse>
{
    private readonly IPlantsRepository _plantsRepository;
    private readonly IClock _clock;

    public AddPlantPhotoOperation(
        ILogger<AddPlantPhotoOperation> logger,
        IValidator<AddPlantPhotoRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository,
        IClock clock) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
        _clock = clock;
    }

    protected override bool RequiresTransaction => false;

    protected override async Task<AddPlantPhotoResponse> Execute(AddPlantPhotoRequest request, IUnitOfWork unitOfWork)
    {
        Plant plant = await _plantsRepository.GetByIdAsync(request.PlantId, unitOfWork)
                      ?? throw new NotFoundException($"No plant with id {request.PlantId}", ExceptionCodes.PLANT_NOT_FOUND);

        byte[] bytes;

        try
        {
            bytes = Convert.FromBase64String(request.ImageBase64);
        }
        catch (FormatException)
        {
            throw new BadRequestException(
                "The photo was not valid base64.",
                ExceptionCodes.VALIDATION_FAILED,
                "Send the raw base64 without a data: prefix.");
        }

        var photo = new PlantPhoto
        {
            Id = Guid.NewGuid(),
            PlantId = plant.Id,
            Image = bytes,
            MediaType = request.MediaType,
            Stage = request.Stage ?? "",
            Note = request.Note ?? "",
            TakenOn = request.TakenOn ?? _clock.Today
        };

        await _plantsRepository.AddPhotoAsync(photo, unitOfWork);

        return new AddPlantPhotoResponse
        {
            Plant = await PlantLoader.LoadAsync(plant.Id, _plantsRepository, unitOfWork),
            PhotoId = photo.Id
        };
    }
}
