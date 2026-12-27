using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Gear;
using RandomTaskTrack.Data.Models.Ai;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Gear;
using RandomTaskTrack.Data.Request.Gear;
using RandomTaskTrack.Data.Response.Gear;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Gear;
using RandomTaskTrack.Interfaces.Repositories.Gear;

namespace RandomTaskTrack.Business.Operations.Gear;

/// <summary>
/// Has the AI look at an item's photos. The item and its photos are already
/// saved, so when this fails the card offers to try again.
/// </summary>
public class ReadGearOperation : BaseOperation<ReadGearRequest, ReadGearResponse>
{
    /// <summary>The newest ones. Matches GearPhotosValidator.</summary>
    private const int MaxPhotos = 4;

    private readonly IGearRepository _gearRepository;
    private readonly IGearReader _reader;

    public ReadGearOperation(
        ILogger<ReadGearOperation> logger,
        IValidator<ReadGearRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IGearRepository gearRepository,
        IGearReader reader) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _gearRepository = gearRepository;
        _reader = reader;
    }

    /// <summary>One UPDATE behind a network call. See ResearchPlantOperation.</summary>
    protected override bool RequiresTransaction => false;

    protected override async Task<ReadGearResponse> Execute(ReadGearRequest request, IUnitOfWork unitOfWork)
    {
        GearItem item = await GetAsync(request.Id, unitOfWork);
        List<GearPhoto> photos = await _gearRepository.GetPhotosAsync(item.Id, MaxPhotos, unitOfWork);

        if (photos.Count == 0)
        {
            throw new BadRequestException("Add a photo first.", ExceptionCodes.VALIDATION_FAILED);
        }

        GearReadingResult result = await _reader.ReadAsync(
            item,
            photos.Select(photo => new AiImage
            {
                Base64 = Convert.ToBase64String(photo.Image),
                MediaType = photo.MediaType
            }).ToList(),
            CancellationToken.None);

        // Read again: that took a while, and it may have been edited meanwhile.
        item = await GetAsync(request.Id, unitOfWork);

        GearMapper.Apply(result.Reading, item);
        item.ReadAt = DateTime.UtcNow;
        item.ReadingModel = result.Model;

        await _gearRepository.UpdateAsync(item, unitOfWork);

        return new ReadGearResponse { Item = GearMapper.ToDto(item) };
    }

    private async Task<GearItem> GetAsync(Guid id, IUnitOfWork unitOfWork) =>
        await _gearRepository.GetByIdAsync(id, unitOfWork)
        ?? throw new NotFoundException($"No gear with id {id}", ExceptionCodes.GEAR_NOT_FOUND);
}
