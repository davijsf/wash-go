using WashGo.Application.DTOs.Bookings;
using WashGo.Domain.Enums;

namespace WashGo.Application.Interfaces;

public interface IBookingService
{
    Task<AvailabilityResponse> GetAvailabilityAsync(Guid carWashId, Guid serviceId, DateOnly date);
    Task<BookingResponse> CreateAsync(Guid clientId, CreateBookingRequest request);
    Task<List<BookingResponse>> GetClientBookingsAsync(Guid clientId);
    Task<BookingResponse> CancelAsClientAsync(Guid clientId, Guid bookingId);

    Task<List<BookingResponse>> GetCarWashBookingsAsync(Guid donoId, DateOnly? data = null);
    Task<BookingResponse> UpdateStatusAsync(Guid donoId, Guid bookingId, BookingStatusEnu status);
}
