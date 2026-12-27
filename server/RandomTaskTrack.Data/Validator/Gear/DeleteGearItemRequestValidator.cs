using FluentValidation;
using RandomTaskTrack.Data.Request.Gear;

namespace RandomTaskTrack.Data.Validator.Gear;

public class DeleteGearItemRequestValidator : AbstractValidator<DeleteGearItemRequest>
{
    public DeleteGearItemRequestValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
    }
}
