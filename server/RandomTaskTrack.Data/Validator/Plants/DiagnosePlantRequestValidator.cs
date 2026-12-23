using FluentValidation;
using RandomTaskTrack.Data.Request.Plants;

namespace RandomTaskTrack.Data.Validator.Plants;

public class DiagnosePlantRequestValidator : AbstractValidator<DiagnosePlantRequest>
{
    public DiagnosePlantRequestValidator()
    {
        RuleFor(x => x.CheckId).NotEmpty();
    }
}
