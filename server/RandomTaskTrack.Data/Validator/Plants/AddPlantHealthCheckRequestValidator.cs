using FluentValidation;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Request.Plants;

namespace RandomTaskTrack.Data.Validator.Plants;

public class AddPlantHealthCheckRequestValidator : AbstractValidator<AddPlantHealthCheckRequest>
{
    /// <summary>The whole plant, the bad leaf, its underside, the soil.</summary>
    private const int MaxPhotos = 4;

    public AddPlantHealthCheckRequestValidator()
    {
        RuleFor(x => x.PlantId).NotEmpty();
        RuleFor(x => x.Comment).MaximumLength(2000);
        RuleFor(x => x.Status).IsInEnum();

        RuleFor(x => x.Photos)
            .Must(photos => photos.Count <= MaxPhotos)
            .WithMessage($"At most {MaxPhotos} photos.");

        RuleForEach(x => x.Photos).ChildRules(photo =>
        {
            photo.RuleFor(p => p.ImageBase64).NotEmpty().MaximumLength(ImageMediaTypes.MaxBase64Length);

            photo.RuleFor(p => p.MediaType)
                .Must(type => ImageMediaTypes.All.Contains(type))
                .WithMessage($"Must be one of {string.Join(", ", ImageMediaTypes.All)}.");
        });

        RuleFor(x => x)
            .Must(x => !string.IsNullOrWhiteSpace(x.Comment) || x.Photos.Count > 0 || x.Status.HasValue)
            .WithMessage("Add a comment, a photo or how it is doing.");
    }
}
