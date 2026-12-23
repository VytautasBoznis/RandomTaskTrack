using FluentValidation;
using RandomTaskTrack.Data.Request.Plants;

namespace RandomTaskTrack.Data.Validator.Plants;

public class DeletePlantHealthCheckRequestValidator : AbstractValidator<DeletePlantHealthCheckRequest>
{
    public DeletePlantHealthCheckRequestValidator()
    {
        RuleFor(x => x.CheckId).NotEmpty();
    }
}
