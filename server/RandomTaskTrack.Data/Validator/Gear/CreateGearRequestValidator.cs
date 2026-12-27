using FluentValidation;
using RandomTaskTrack.Data.Request.Gear;

namespace RandomTaskTrack.Data.Validator.Gear;

public class CreateGearRequestValidator : AbstractValidator<CreateGearRequest>
{
    /// <summary>A whole workshop at once. More than that is the wrong text pasted.</summary>
    private const int MaxItems = 200;

    public CreateGearRequestValidator()
    {
        RuleFor(x => x.Items).NotEmpty().Must(items => items.Count <= MaxItems)
            .WithMessage($"No more than {MaxItems} items at a time.");

        RuleForEach(x => x.Items).SetValidator(new GearDraftValidator());

        RuleForEach(x => x.Items)
            .Must(item => !string.IsNullOrWhiteSpace(item.Name))
            .WithMessage("Give it a name, or a photo to read one from.")
            .When(x => x.Photos.Count == 0);

        RuleFor(x => x.Photos).SetValidator(new GearPhotosValidator());

        RuleFor(x => x.Items)
            .Must(items => items.Count == 1)
            .WithMessage("Photos go with one item at a time.")
            .When(x => x.Photos.Count > 0);
    }
}
