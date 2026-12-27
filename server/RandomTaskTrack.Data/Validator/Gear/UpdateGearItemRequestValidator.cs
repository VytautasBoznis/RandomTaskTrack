using FluentValidation;
using RandomTaskTrack.Data.Request.Gear;

namespace RandomTaskTrack.Data.Validator.Gear;

public class UpdateGearItemRequestValidator : AbstractValidator<UpdateGearItemRequest>
{
    public UpdateGearItemRequestValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
        RuleFor(x => x.Item).NotNull().SetValidator(new GearDraftValidator());
        RuleFor(x => x.Item.Name).NotEmpty().When(x => x.Item is not null);
    }
}
