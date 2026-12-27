using FluentValidation;
using RandomTaskTrack.Data.Request.Plants;

namespace RandomTaskTrack.Data.Validator.Plants;

public class AskPlantNeedsRequestValidator : AbstractValidator<AskPlantNeedsRequest>
{
    public AskPlantNeedsRequestValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
    }
}
