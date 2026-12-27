using FluentValidation;
using RandomTaskTrack.Data.Request.Projects;

namespace RandomTaskTrack.Data.Validator.Projects;

public class DeleteProjectRequestValidator : AbstractValidator<DeleteProjectRequest>
{
    public DeleteProjectRequestValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
    }
}
