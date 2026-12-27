using FluentValidation;
using RandomTaskTrack.Data.Request.Plants;

namespace RandomTaskTrack.Data.Validator.Plants;

public class AnswerPlantSearchRequestValidator : AbstractValidator<AnswerPlantSearchRequest>
{
    public AnswerPlantSearchRequestValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
    }
}
