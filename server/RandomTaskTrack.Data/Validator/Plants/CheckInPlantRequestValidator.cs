using FluentValidation;
using RandomTaskTrack.Data.Request.Plants;

namespace RandomTaskTrack.Data.Validator.Plants;

public class CheckInPlantRequestValidator : AbstractValidator<CheckInPlantRequest>
{
    public CheckInPlantRequestValidator()
    {
        RuleFor(x => x.PlantId).NotEmpty();
        RuleFor(x => x.Note).MaximumLength(1000);
    }
}
