using System.Text.Json;
using RandomTaskTrack.Data.Dtos.Gear;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Gear;
using RandomTaskTrack.Data.Request.Gear;

namespace RandomTaskTrack.Business.Gear;

/// <summary>Where a draft or a reading becomes an item, and an item a DTO.</summary>
internal static class GearMapper
{
    /// <summary>Running low, when nobody said when: a fifth of what there is.</summary>
    private const decimal LowShare = 0.2m;

    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web);

    public static void Apply(GearDraft draft, GearItem item)
    {
        item.Kind = draft.Kind;
        item.Name = draft.Name.Trim();
        item.Quantity = draft.Quantity?.Trim() ?? "";
        item.Amount = draft.Amount;
        item.Unit = draft.Unit;
        item.LowAt = draft.LowAt;
        item.Location = draft.Location?.Trim() ?? "";
        item.Specs = draft.Specs?.Trim() ?? "";
        item.UsedFor = draft.UsedFor?.Trim() ?? "";

        SettleAmount(item);
    }

    /// <summary>Only fills in what is empty: what the owner typed is not a guess.</summary>
    public static void Apply(GearReading reading, GearItem item)
    {
        // Without a name the photo is all there is to go by, for the kind too.
        if (item.Name == "")
        {
            item.Name = reading.Name;

            if (Enum.TryParse(reading.Kind, ignoreCase: true, out GearKind kind) && Enum.IsDefined(kind))
            {
                item.Kind = kind;
            }
        }

        if (item.Specs == "")
        {
            item.Specs = reading.Specs;
        }

        if (item.Amount is null)
        {
            item.Amount = reading.Amount;
            item.Unit = reading.Unit;
        }

        item.Reading = JsonSerializer.Serialize(reading, Options);

        SettleAmount(item);
    }

    public static GearItemDto ToDto(GearItem item) => new()
    {
        Id = item.Id,
        Kind = item.Kind,
        Name = item.Name,
        Quantity = item.Quantity,
        Amount = item.Amount,
        Unit = item.Unit,
        LowAt = item.LowAt,
        Location = item.Location,
        Specs = item.Specs,
        UsedFor = item.UsedFor,
        Reading = item.Reading is null ? null : JsonSerializer.Deserialize<GearReading>(item.Reading, Options),
        ReadAt = item.ReadAt,
        ReadingModel = item.ReadingModel,
        PhotoIds = item.PhotoIds,
        CreatedAt = item.CreatedAt,
        UpdatedAt = item.UpdatedAt
    };

    public static List<GearPhoto> ToPhotos(Guid itemId, List<GearPhotoDraft> drafts) =>
        drafts.Select(draft => new GearPhoto
        {
            Id = Guid.NewGuid(),
            ItemId = itemId,
            Image = Decode(draft.ImageBase64),
            MediaType = draft.MediaType
        }).ToList();

    /// <summary>A consumable has an amount and everything else a quantity, never both.</summary>
    private static void SettleAmount(GearItem item)
    {
        if (item.Kind == GearKind.Consumable)
        {
            item.Quantity = "";
        }

        if (item.Kind != GearKind.Consumable || item.Amount is null)
        {
            item.Amount = null;
            item.Unit = null;
            item.LowAt = null;
            return;
        }

        item.LowAt ??= Math.Round(item.Amount.Value * LowShare, 3);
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
