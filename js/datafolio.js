---
layout: compress
---

var flickr_api = "https://api.flickr.com/services/rest/";
var flickr_api_key = "{{ site.flickr_api_key }}";

function flickr_photo_url(photo)
{
  return "https://farm" + photo.farm 
    + ".staticflickr.com/" + photo.server + "/" 
    + photo.id + "_" + photo.secret + "_b.jpg";
}

var gallery_cache = [];

function blueimp_gallery(photoset_id)
{
  blueimp.Gallery(gallery_cache[photoset_id]
    , { useBootstrapModal : false, event : event, container: '#blueimp-gallery' });  
}

function blueimp_video(photoset_id)
{
  blueimp.Gallery(gallery_cache[photoset_id]
    , { useBootstrapModal : false, event : event, container: '#blueimp-gallery' });  
}

function flickr_photosets(photoset_id) 
{
  if(photoset_id in gallery_cache)
  {
    blueimp_gallery(photoset_id);
    return;
  }

  var spinner = $('#' + photoset_id + ' .tag');
  var spinner_text = spinner.text();
  spinner.text("fetching");
  spinner.addClass("animate");

  $.getJSON(flickr_api, 
    {
      method : "flickr.photosets.getPhotos",
      api_key : flickr_api_key, 
      photoset_id : photoset_id,
      format : "json",
      nojsoncallback : 1
    })

  .done(function(data) 
  {
    if(!data.photoset)
        return;

    var gallery = [];

    $.each(data.photoset.photo, function(i, photo) {
      gallery.push( { href  : flickr_photo_url(photo), title : photo.title } ) });

    gallery_cache[photoset_id] = gallery;
    blueimp_gallery(photoset_id);
  })
  .fail( function(data, textStatus, error) 
  {
    alert("flickr.photosets.getPhotos as json failed, status: " + textStatus + ", error: " + error);
  })
  .always( function() 
  { 
    spinner.removeClass("animate");
    spinner.text(spinner_text);
  });
}

$(document).ready(function() 
{ 
  new Clipboard('.btn-clipboard');

  function loadAndPlayVideo(video)
  {
    var source = video.querySelector('source[data-src]');

    if(source)
    {
      source.src = source.getAttribute('data-src');
      source.removeAttribute('data-src');
      video.load();
    }

    video.defaultMuted = true;
    video.muted = true;

    var playPromise = video.play();
    if(playPromise)
      playPromise.catch(function() {});
  }

  var lazyVideos = document.querySelectorAll('video[data-lazy-video]');
  if('IntersectionObserver' in window)
  {
    var videoObserver = new IntersectionObserver(function(entries, observer)
    {
      entries.forEach(function(entry)
      {
        if(!entry.isIntersecting)
          return;

        loadAndPlayVideo(entry.target);
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '200px 0px' });

    lazyVideos.forEach(function(video) { videoObserver.observe(video); });
  }
  else
  {
    lazyVideos.forEach(loadAndPlayVideo);
  }

  $('.flickr').on('click', function(event) 
  { 
    event.preventDefault();
    flickr_photosets($(this).attr("id")); 
  });

  var scroll = getURLParameter("scroll");
  if(scroll)
  {
    var url = window.location.href;
    url = url.replace(/scroll=\d*&?/, '');
    url = url.replace(/&$/, '');
    url = url.replace(/\/\?$/, '/');

    window.history.pushState("string", "Title", url);

    $(window).scrollTop(scroll);
  }

  $('[data-carousel-prev], [data-carousel-next]').on('click', function()
  {
    var carousel = $(this).closest('.art-carousel');
    var track = carousel.find('[data-carousel-track]').get(0);

    if(!track || track.children.length < 2)
      return;

    var direction = $(this).is('[data-carousel-next]') ? 1 : -1;
    var cards = track.children;
    var step = cards[1].offsetLeft - cards[0].offsetLeft;
    var visibleCards = Math.max(1, Math.round(track.clientWidth / step));
    var distance = step * visibleCards * direction;

    var behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    track.scrollBy({ left: distance, behavior: behavior });
  });

  $('.art-carousel-gallery').each(function()
  {
    var carousel = $(this);
    var track = carousel.find('[data-carousel-track]').get(0);
    var previous = carousel.find('[data-carousel-prev]');
    var next = carousel.find('[data-carousel-next]');

    function updateControls()
    {
      previous.prop('disabled', track.scrollLeft <= 1);
      next.prop('disabled', track.scrollLeft >= track.scrollWidth - track.clientWidth - 1);
    }

    track.addEventListener('scroll', updateControls, { passive: true });
    $(window).on('resize', updateControls);
    updateControls();
  });

  var artPreviewOverlay = $('[data-art-preview-overlay]');
  var artPreviewImage = $('[data-art-preview-image]');
  var artPreviewVideo = $('[data-art-preview-video]');
  var artPreviewPrevious = $('[data-art-preview-prev]');
  var artPreviewNext = $('[data-art-preview-next]');
  var artPreviewClose = artPreviewOverlay.find('button[data-art-preview-close]');
  var artPreviewTrigger = null;
  var artPreviewItems = $();
  var artPreviewIndex = 0;

  function resetArtPreviewVideo()
  {
    if(!artPreviewVideo.attr('src'))
      return;

    artPreviewVideo.get(0).pause();
    artPreviewVideo.removeAttr('src');
    artPreviewVideo.get(0).load();
  }

  function showArtPreview(index)
  {
    if(index < 0 || index >= artPreviewItems.length)
      return;

    artPreviewIndex = index;
    var item = artPreviewItems.eq(index);
    var image = item.find('[data-art-preview-trigger]');
    var video = item.find('video');
    var focused = document.activeElement;

    resetArtPreviewVideo();
    artPreviewImage.prop('hidden', !image.length);
    artPreviewVideo.prop('hidden', !video.length);

    if(image.length)
    {
      artPreviewImage.attr('src', image.attr('data-art-preview-src'));
      artPreviewImage.attr('alt', image.attr('data-art-preview-alt'));
    }
    else
    {
      artPreviewImage.removeAttr('src');
      artPreviewImage.attr('alt', '');
      artPreviewVideo.attr('src', video.find('source').attr('src'));
      artPreviewVideo.attr('aria-label', video.attr('aria-label'));
    }

    artPreviewPrevious.prop('disabled', index === 0);
    artPreviewNext.prop('disabled', index === artPreviewItems.length - 1);
    if(focused && (focused.disabled || focused.hidden))
      artPreviewClose.focus();
  }

  function closeArtPreview()
  {
    artPreviewOverlay.attr('hidden', true);
    $('body').removeClass('art-preview-open');
    artPreviewImage.removeAttr('src');
    artPreviewImage.attr('alt', '');
    resetArtPreviewVideo();
    artPreviewVideo.prop('hidden', true);
    artPreviewItems = $();
    if(artPreviewTrigger)
    {
      artPreviewTrigger.focus();
      artPreviewTrigger = null;
    }
  }

  $('[data-art-preview-trigger]').on('click', function()
  {
    artPreviewTrigger = this;
    var card = $(this).closest('.art-carousel-card');
    artPreviewItems = card.parent().children('.art-carousel-card');
    showArtPreview(artPreviewItems.index(card));
    artPreviewOverlay.removeAttr('hidden');
    $('body').addClass('art-preview-open');
    artPreviewClose.focus();
  });

  artPreviewPrevious.on('click', function()
  {
    showArtPreview(artPreviewIndex - 1);
  });

  artPreviewNext.on('click', function()
  {
    showArtPreview(artPreviewIndex + 1);
  });

  $('[data-art-preview-close]').on('click', function()
  {
    closeArtPreview();
  });

  $(document).on('keydown', function(event)
  {
    if(!artPreviewOverlay.length || artPreviewOverlay.is('[hidden]'))
      return;

    if(event.key === 'Escape')
      closeArtPreview();
    if(event.key === 'ArrowLeft' || event.key === 'ArrowRight')
    {
      event.preventDefault();
      showArtPreview(artPreviewIndex + (event.key === 'ArrowLeft' ? -1 : 1));
    }
    if(event.key === 'Tab')
    {
      var focusable = artPreviewOverlay.find('button:enabled, video:not([hidden])');
      if(event.shiftKey && document.activeElement === focusable.get(0))
      {
        event.preventDefault();
        focusable.last().focus();
      }
      else if(!event.shiftKey && document.activeElement === focusable.get(-1))
      {
        event.preventDefault();
        focusable.first().focus();
      }
    }
  });

});

function scrollAwareHRef(object, href)
{
  object.attr('href', href + "?scroll=" + $(window).scrollTop());
}

function getURLParameter(sParam)
{
  var sPageURL = window.location.search.substring(1);
  var sURLVariables = sPageURL.split('&');

  for (var i = 0; i < sURLVariables.length; i++)
  {
    var sParameterName = sURLVariables[i].split('=');
    if (sParameterName[0] == sParam)
      return sParameterName[1];
  }
  return null;
}

{% comment %} honeypot for blocking spam {% endcomment %}
jQuery.validator.addMethod("empty", function(value, element) {
  return this.optional(element) || (value.length === 0 || !value.trim());
}, "Please verify you are not a bot.");

$("#contact-form").validate({

  lang : '{{ page.lang }}',

  rules : {
    name     : { required : true },
    nobot    : { maxlength: 0, empty : true }, {% comment %} honeypot for blocking spam {% endcomment %}
    _replyto : { required : true, email : true },
    message  : { required : true, maxlength : 1024 } }, 

  errorClass   : 'error form-control-static text-warning',
  errorElement : 'small',

  highlight : function(label) 
  { $(label).closest('.form-group').addClass('has-warning'); },

  success : function(label) 
  { $(label).closest('.form-group').removeClass('has-warning');
    $(label).remove(); },

  submitHandler : function(form) 
  { $.ajax(
    { url  : form.action,
      type : form.method,
      data : $(form).serializeJSON()
    });
  }
});
