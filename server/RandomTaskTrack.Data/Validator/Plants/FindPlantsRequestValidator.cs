using FluentValidation;
using RandomTaskTrack.Data.Request.Plants;

namespace RandomTaskTrack.Data.Validator.Plants;

public class FindPlantsRequestValidator : AbstractValidator<FindPlantsRequest>
{
    public FindPlantsRequestValidator()
    {
        RuleFor(x => x.LatinName).MaximumLength(200);
    }
}
