using FluentValidation;
using RandomTaskTrack.Data.Request.Gear;

namespace RandomTaskTrack.Data.Validator.Gear;

public class AddGearPhotosRequestValidator : AbstractValidator<AddGearPhotosRequest>
{
    public AddGearPhotosRequestValidator()
    {
        RuleFor(x => x.ItemId).NotEmpty();
        RuleFor(x => x.Photos).NotEmpty().SetValidator(new GearPhotosValidator());
    }
}
