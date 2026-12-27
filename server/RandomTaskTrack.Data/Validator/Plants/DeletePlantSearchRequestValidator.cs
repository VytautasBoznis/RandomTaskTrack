using FluentValidation;
using RandomTaskTrack.Data.Request.Plants;

namespace RandomTaskTrack.Data.Validator.Plants;

public class DeletePlantSearchRequestValidator : AbstractValidator<DeletePlantSearchRequest>
{
    public DeletePlantSearchRequestValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
    }
}
