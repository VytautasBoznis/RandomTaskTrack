using FluentValidation;
using RandomTaskTrack.Data.Request.Gear;

namespace RandomTaskTrack.Data.Validator.Gear;

public class GetGearPhotoRequestValidator : AbstractValidator<GetGearPhotoRequest>
{
    public GetGearPhotoRequestValidator()
    {
        RuleFor(x => x.PhotoId).NotEmpty();
    }
}
