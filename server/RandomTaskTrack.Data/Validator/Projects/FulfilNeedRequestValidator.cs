using FluentValidation;
using RandomTaskTrack.Data.Request.Projects;
using RandomTaskTrack.Data.Validator.Gear;

namespace RandomTaskTrack.Data.Validator.Projects;

public class FulfilNeedRequestValidator : AbstractValidator<FulfilNeedRequest>
{
    public FulfilNeedRequestValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
        RuleFor(x => x.Item).NotNull().SetValidator(new GearDraftValidator());
        RuleFor(x => x.Item.Name).NotEmpty().When(x => x.Item is not null);
    }
}
