using FluentValidation;
using RandomTaskTrack.Data.Request.Gear;

namespace RandomTaskTrack.Data.Validator.Gear;

public class DeleteGearPhotoRequestValidator : AbstractValidator<DeleteGearPhotoRequest>
{
    public DeleteGearPhotoRequestValidator()
    {
        RuleFor(x => x.PhotoId).NotEmpty();
    }
}
