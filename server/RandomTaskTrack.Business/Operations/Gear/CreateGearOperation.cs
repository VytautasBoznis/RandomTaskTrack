using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Gear;
using RandomTaskTrack.Data.Models.Gear;
using RandomTaskTrack.Data.Request.Gear;
using RandomTaskTrack.Data.Response.Gear;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Gear;

namespace RandomTaskTrack.Business.Operations.Gear;

public class CreateGearOperation : BaseOperation<CreateGearRequest, CreateGearResponse>
{
    private readonly IGearRepository _gearRepository;

    public CreateGearOperation(
        ILogger<CreateGearOperation> logger,
        IValidator<CreateGearRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IGearRepository gearRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _gearRepository = gearRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<CreateGearResponse> Execute(CreateGearRequest request, IUnitOfWork unitOfWork)
    {
        // Stamped here rather than read back: a pasted list would be a query per item.
        DateTime now = DateTime.UtcNow;

        List<GearItem> items = request.Items
            .Select(draft =>
            {
                var item = new GearItem { Id = Guid.NewGuid(), CreatedAt = now, UpdatedAt = now };

                GearMapper.Apply(draft, item);

                return item;
            })
            .ToList();

        await _gearRepository.CreateAsync(items, unitOfWork);

        if (request.Photos.Count > 0)
        {
            List<GearPhoto> photos = GearMapper.ToPhotos(items[0].Id, request.Photos);

            await _gearRepository.AddPhotosAsync(photos, unitOfWork);

            items[0].PhotoIds = photos.Select(photo => photo.Id).ToArray();
        }

        return new CreateGearResponse { Items = items.Select(GearMapper.ToDto).ToList() };
    }
}
