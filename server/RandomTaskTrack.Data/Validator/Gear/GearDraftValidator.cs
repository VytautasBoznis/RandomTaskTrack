using FluentValidation;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Request.Gear;

namespace RandomTaskTrack.Data.Validator.Gear;

/// <summary>Everything about an item but its name, which a photo can stand in for.</summary>
public class GearDraftValidator : AbstractValidator<GearDraft>
{
    private const decimal MaxAmount = 1_000_000;

    public GearDraftValidator()
    {
        RuleFor(x => x.Kind).IsInEnum();
        RuleFor(x => x.Name).MaximumLength(200);
        RuleFor(x => x.Quantity).MaximumLength(100);
        RuleFor(x => x.Amount).InclusiveBetween(0, MaxAmount);
        RuleFor(x => x.LowAt).InclusiveBetween(0, MaxAmount);

        RuleFor(x => x.Unit)
            .Must(unit => GearUnits.All.Contains(unit))
            .WithMessage($"The amount needs a unit: {string.Join(", ", GearUnits.All)}.")
            .When(x => x.Amount.HasValue);

        RuleFor(x => x.Location).MaximumLength(200);
        RuleFor(x => x.Specs).MaximumLength(2000);
        RuleFor(x => x.UsedFor).MaximumLength(500);
    }
}
