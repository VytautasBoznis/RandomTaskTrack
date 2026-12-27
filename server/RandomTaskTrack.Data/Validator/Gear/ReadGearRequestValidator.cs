using FluentValidation;
using RandomTaskTrack.Data.Request.Gear;

namespace RandomTaskTrack.Data.Validator.Gear;

public class ReadGearRequestValidator : AbstractValidator<ReadGearRequest>
{
    public ReadGearRequestValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
    }
}
