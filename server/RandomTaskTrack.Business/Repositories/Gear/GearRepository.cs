using Dapper;
using RandomTaskTrack.Data.Models.Gear;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Gear;

namespace RandomTaskTrack.Business.Repositories.Gear;

public class GearRepository : IGearRepository
{
    private const string SelectColumns = @"
        g.id, g.kind, g.name, g.quantity, g.amount, g.unit, g.low_at, g.location, g.specs, g.used_for,
        g.reading::text AS reading, g.read_at, g.reading_model, g.created_at, g.updated_at,
        ARRAY(SELECT p.id
              FROM tracker.gear_photos p
              WHERE p.item_id = g.id
              ORDER BY p.created_at DESC, p.id) AS photo_ids";

    public async Task<List<GearItem>> GetAllAsync(IUnitOfWork unitOfWork)
    {
        var rows = await unitOfWork.Connection.QueryAsync<GearItem>(
            $@"SELECT {SelectColumns}
               FROM tracker.gear_items g
               ORDER BY g.kind, lower(g.name), g.created_at",
            transaction: unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task<GearItem?> GetByIdAsync(Guid id, IUnitOfWork unitOfWork)
    {
        return await unitOfWork.Connection.QueryFirstOrDefaultAsync<GearItem>(
            $"SELECT {SelectColumns} FROM tracker.gear_items g WHERE g.id = @id",
            new { id },
            unitOfWork.Transaction);
    }

    public async Task CreateAsync(List<GearItem> items, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"INSERT INTO tracker.gear_items
                  (id, kind, name, quantity, amount, unit, low_at, location, specs, used_for)
              VALUES
                  (@Id, @Kind, @Name, @Quantity, @Amount, @Unit, @LowAt, @Location, @Specs, @UsedFor)",
            items,
            unitOfWork.Transaction);
    }

    public async Task UpdateAsync(GearItem item, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"UPDATE tracker.gear_items
              SET kind          = @Kind,
                  name          = @Name,
                  quantity      = @Quantity,
                  amount        = @Amount,
                  unit          = @Unit,
                  low_at        = @LowAt,
                  location      = @Location,
                  specs         = @Specs,
                  used_for      = @UsedFor,
                  reading       = @Reading::jsonb,
                  read_at       = @ReadAt,
                  reading_model = @ReadingModel,
                  updated_at    = now()
              WHERE id = @Id",
            item,
            unitOfWork.Transaction);
    }

    public async Task<bool> DeleteAsync(Guid id, IUnitOfWork unitOfWork)
    {
        int affected = await unitOfWork.Connection.ExecuteAsync(
            "DELETE FROM tracker.gear_items WHERE id = @id",
            new { id },
            unitOfWork.Transaction);

        return affected > 0;
    }

    public async Task AddPhotosAsync(List<GearPhoto> photos, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"INSERT INTO tracker.gear_photos (id, item_id, image, media_type)
              VALUES (@Id, @ItemId, @Image, @MediaType)",
            photos,
            unitOfWork.Transaction);
    }

    public async Task<GearPhoto?> GetPhotoAsync(Guid photoId, IUnitOfWork unitOfWork)
    {
        return await unitOfWork.Connection.QueryFirstOrDefaultAsync<GearPhoto>(
            "SELECT id, item_id, image, media_type FROM tracker.gear_photos WHERE id = @photoId",
            new { photoId },
            unitOfWork.Transaction);
    }

    public async Task<List<GearPhoto>> GetPhotosAsync(Guid itemId, int limit, IUnitOfWork unitOfWork)
    {
        var rows = await unitOfWork.Connection.QueryAsync<GearPhoto>(
            @"SELECT id, item_id, image, media_type
              FROM tracker.gear_photos
              WHERE item_id = @itemId
              ORDER BY created_at DESC, id
              LIMIT @limit",
            new { itemId, limit },
            unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task<bool> DeletePhotoAsync(Guid photoId, IUnitOfWork unitOfWork)
    {
        int affected = await unitOfWork.Connection.ExecuteAsync(
            "DELETE FROM tracker.gear_photos WHERE id = @photoId",
            new { photoId },
            unitOfWork.Transaction);

        return affected > 0;
    }
}
