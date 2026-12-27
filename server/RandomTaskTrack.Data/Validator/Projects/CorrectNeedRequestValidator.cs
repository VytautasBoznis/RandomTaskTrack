using FluentValidation;
using RandomTaskTrack.Data.Request.Projects;

namespace RandomTaskTrack.Data.Validator.Projects;

public class CorrectNeedRequestValidator : AbstractValidator<CorrectNeedRequest>
{
    public CorrectNeedRequestValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
    }
}
