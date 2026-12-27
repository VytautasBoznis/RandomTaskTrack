using FluentValidation;
using RandomTaskTrack.Data.Request.Plants;

namespace RandomTaskTrack.Data.Validator.Plants;

public class CheckPlantCandidateRequestValidator : AbstractValidator<CheckPlantCandidateRequest>
{
    public CheckPlantCandidateRequestValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
    }
}
