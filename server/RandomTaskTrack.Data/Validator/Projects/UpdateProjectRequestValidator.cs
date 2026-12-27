using FluentValidation;
using RandomTaskTrack.Data.Request.Projects;

namespace RandomTaskTrack.Data.Validator.Projects;

public class UpdateProjectRequestValidator : AbstractValidator<UpdateProjectRequest>
{
    public UpdateProjectRequestValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Details).MaximumLength(4000);
    }
}
