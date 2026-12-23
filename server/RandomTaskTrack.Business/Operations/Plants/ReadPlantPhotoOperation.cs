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
using RandomTaskTrack.Interfaces.Plants;
using RandomTaskTrack.Interfaces.Repositories.Plants;

namespace RandomTaskTrack.Business.Operations.Plants;

/// <summary>
/// Asks the AI what a stored photo shows, and labels it with the answer. Apart
/// from the upload so that a read which fails can be asked for again without
/// photographing the plant again.
/// </summary>
public class ReadPlantPhotoOperation : BaseOperation<ReadPlantPhotoRequest, ReadPlantPhotoResponse>
{
    private readonly IPlantsRepository _plantsRepository;
    private readonly IPlantResearcher _researcher;

    public ReadPlantPhotoOperation(
        ILogger<ReadPlantPhotoOperation> logger,
        IValidator<ReadPlantPhotoRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository,
        IPlantResearcher researcher) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
        _researcher = researcher;
    }

    /// <summary>One UPDATE behind a network call. See ResearchPlantOperation.</summary>
    protected override bool RequiresTransaction => false;

    protected override async Task<ReadPlantPhotoResponse> Execute(ReadPlantPhotoRequest request, IUnitOfWork unitOfWork)
    {
        PlantPhoto photo = await _plantsRepository.GetPhotoAsync(request.PhotoId, unitOfWork)
                           ?? throw new NotFoundException($"No photo with id {request.PhotoId}", ExceptionCodes.PLANT_NOT_FOUND);

        Plant plant = await _plantsRepository.GetByIdAsync(photo.PlantId, unitOfWork)
                      ?? throw new NotFoundException($"No plant with id {photo.PlantId}", ExceptionCodes.PLANT_NOT_FOUND);

        PlantStageRead read = await _researcher.ReadStageAsync(plant, PlantMapper.ToAiImage(photo), CancellationToken.None);

        await _plantsRepository.SavePhotoReadAsync(
            photo.Id,
            read.Stage,
            string.IsNullOrWhiteSpace(photo.Note) ? read.Note : photo.Note,
            unitOfWork);

        return new ReadPlantPhotoResponse
        {
            Plant = await PlantLoader.LoadAsync(plant.Id, _plantsRepository, unitOfWork)
        };
    }
}
