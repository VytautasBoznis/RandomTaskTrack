using FluentValidation;
using RandomTaskTrack.Data.Request.Plants;

namespace RandomTaskTrack.Data.Validator.Plants;

public class ReadPlantPhotoRequestValidator : AbstractValidator<ReadPlantPhotoRequest>
{
    public ReadPlantPhotoRequestValidator()
    {
        RuleFor(x => x.PhotoId).NotEmpty();
    }
}
