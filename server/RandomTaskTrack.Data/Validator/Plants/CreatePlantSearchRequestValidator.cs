using FluentValidation;
using RandomTaskTrack.Data.Request.Plants;

namespace RandomTaskTrack.Data.Validator.Plants;

public class CreatePlantSearchRequestValidator : AbstractValidator<CreatePlantSearchRequest>
{
    public CreatePlantSearchRequestValidator()
    {
        RuleFor(x => x.Query).NotEmpty().MaximumLength(1000);
    }
}
