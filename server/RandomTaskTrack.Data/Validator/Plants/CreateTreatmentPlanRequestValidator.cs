using FluentValidation;
using RandomTaskTrack.Data.Request.Plants;

namespace RandomTaskTrack.Data.Validator.Plants;

public class CreateTreatmentPlanRequestValidator : AbstractValidator<CreateTreatmentPlanRequest>
{
    public CreateTreatmentPlanRequestValidator()
    {
        RuleFor(x => x.CheckId).NotEmpty();
        RuleFor(x => x.Steps).NotEmpty();

        RuleForEach(x => x.Steps).ChildRules(step =>
        {
            step.RuleFor(s => s.Title).NotEmpty().MaximumLength(200);
            step.RuleFor(s => s.DayOffset).InclusiveBetween(0, 365);
        });
    }
}
