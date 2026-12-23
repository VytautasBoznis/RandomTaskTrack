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
/// Writes one entry into the health log and asks nobody anything. The diagnosis
/// is DiagnosePlantOperation, called separately: it can take minutes and it can
/// fail, and neither should be able to lose four photos and a paragraph.
/// </summary>
public class AddPlantHealthCheckOperation : BaseOperation<AddPlantHealthCheckRequest, AddPlantHealthCheckResponse>
{
    private readonly IPlantsRepository _plantsRepository;
    private readonly IClock _clock;

    public AddPlantHealthCheckOperation(
        ILogger<AddPlantHealthCheckOperation> logger,
        IValidator<AddPlantHealthCheckRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository,
        IClock clock) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
        _clock = clock;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<AddPlantHealthCheckResponse> Execute(AddPlantHealthCheckRequest request, IUnitOfWork unitOfWork)
    {
        Plant plant = await _plantsRepository.GetByIdAsync(request.PlantId, unitOfWork)
                      ?? throw new NotFoundException($"No plant with id {request.PlantId}", ExceptionCodes.PLANT_NOT_FOUND);

        var check = new PlantHealthCheck
        {
            Id = Guid.NewGuid(),
            PlantId = plant.Id,
            Status = request.Status,
            Comment = request.Comment?.Trim() ?? "",
            CheckedOn = _clock.Today
        };

        await _plantsRepository.AddHealthCheckAsync(check, unitOfWork);

        foreach (PlantHealthPhoto photo in request.Photos)
        {
            await _plantsRepository.AddPhotoAsync(new PlantPhoto
            {
                Id = Guid.NewGuid(),
                PlantId = plant.Id,
                HealthCheckId = check.Id,
                Image = Decode(photo.ImageBase64),
                MediaType = photo.MediaType,
                TakenOn = check.CheckedOn
            }, unitOfWork);
        }

        return new AddPlantHealthCheckResponse
        {
            Plant = await PlantLoader.LoadAsync(plant.Id, _plantsRepository, unitOfWork)
        };
    }

    private static byte[] Decode(string base64)
    {
        try
        {
            return Convert.FromBase64String(base64);
        }
        catch (FormatException)
        {
            throw new BadRequestException(
                "The photo was not valid base64.",
                ExceptionCodes.VALIDATION_FAILED,
                "Send the raw base64 without a data: prefix.");
        }
    }
}
