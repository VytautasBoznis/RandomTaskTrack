using FluentValidation;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Request.Gear;

namespace RandomTaskTrack.Data.Validator.Gear;

public class GearPhotosValidator : AbstractValidator<List<GearPhotoDraft>>
{
    /// <summary>The front, the back, the small print and the thing itself.</summary>
    private const int MaxPhotos = 4;

    public GearPhotosValidator()
    {
        RuleFor(x => x.Count).LessThanOrEqualTo(MaxPhotos).WithMessage($"At most {MaxPhotos} photos at a time.");

        RuleForEach(x => x).ChildRules(photo =>
        {
            photo.RuleFor(p => p.ImageBase64).NotEmpty().MaximumLength(ImageMediaTypes.MaxBase64Length);

            photo.RuleFor(p => p.MediaType)
                .Must(type => ImageMediaTypes.All.Contains(type))
                .WithMessage($"Must be one of {string.Join(", ", ImageMediaTypes.All)}.");
        });
    }
}
