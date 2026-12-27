using FluentValidation;
using RandomTaskTrack.Data.Request.Projects;

namespace RandomTaskTrack.Data.Validator.Projects;

public class AskProjectNeedsRequestValidator : AbstractValidator<AskProjectNeedsRequest>
{
    public AskProjectNeedsRequestValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
    }
}
